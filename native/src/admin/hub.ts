// The draft: it lives in the browser, the server checks it a quarter of a
// second after a change, and stores it when the owner says so.

import { apiFetch } from "emdash/plugin-utils";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { Answer } from "../../../core/src/checks.ts";
import type { Settings } from "../../../core/src/settings.ts";
import { PLUGIN_ID } from "../../../core/src/version.ts";
import { fitZones } from "../../../core/src/zones.ts";
import type { Answers, Requests } from "../api.ts";
import { lang } from "./words.ts";

const PAUSE = 250;

async function ask<R extends keyof Answers>(route: R, body: Omit<Requests[R], "lang">): Promise<Answers[R]> {
	const response = await apiFetch(`/_emdash/api/plugins/${PLUGIN_ID}/${route}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ ...body, lang }),
	});
	if (!response.ok) throw new Error(String(response.status));
	return ((await response.json()) as { data: Answers[R] }).data;
}

type Problem = "" | "failed" | "changed" | "long" | "bad";

/** Unsaved work of a screen that was left by the browser's back button. */
let kept: { draft: Settings; rev: string | null } | null = null;

export class Hub {
	draft!: Settings;
	answer!: Answer;
	rev: string | null = null;
	/** When the pages last asked for the hub. */
	seen: number | null = null;
	ready = false;
	dirty = false;
	busy = false;
	/** The last save went through, and nothing changed since. */
	saved = false;
	problem: Problem = "";
	/** The owner said they leave without saving. */
	leaving = false;
	/** Where the keyboard goes after the next drawing: the first of these that can take it. */
	focus: string[] = [];

	private version = 0;
	private listeners = new Set<() => void>();
	private timer: ReturnType<typeof setTimeout> | undefined;
	private asked = 0;

	subscribe = (listener: () => void) => {
		this.listeners.add(listener);
		return () => void this.listeners.delete(listener);
	};
	snapshot = () => this.version;
	private draw() {
		this.version++;
		for (const listener of this.listeners) listener();
	}

	/** Reads what is stored; what was typed before is gone, unless it was kept. */
	load = async () => {
		clearTimeout(this.timer);
		const mine = ++this.asked;
		this.problem = "";
		this.draw();
		try {
			const { settings, rev, answer, seen } = await ask("load", {});
			if (mine !== this.asked) return;
			Object.assign(this, { draft: settings, rev, answer, seen, ready: true, dirty: false, saved: false });
			if (kept) {
				// With the revision it began from: a save over someone else's is refused.
				Object.assign(this, kept, { dirty: true });
				this.check();
			}
			kept = null;
		} catch {
			if (mine !== this.asked) return;
			this.problem = "failed";
		}
		this.draw();
	};

	edit = (change: (draft: Settings) => void) => {
		const next = structuredClone(this.draft);
		change(next);
		this.draft = fitZones(this.draft, next);
		this.dirty = true;
		this.saved = false;
		this.leaving = false;
		this.check();
		this.draw();
	};

	private check() {
		clearTimeout(this.timer);
		this.timer = setTimeout(async () => {
			const mine = ++this.asked;
			const answer = await ask("check", { draft: this.draft }).catch(() => null);
			if (!answer || mine !== this.asked) return;
			this.answer = answer;
			this.draw();
		}, PAUSE);
	}

	/** `change` is made in what is stored, and in the draft only once that worked. */
	save = async (change: (draft: Settings) => void = () => {}) => {
		if (this.busy) return;
		clearTimeout(this.timer);
		this.asked++;
		const before = this.draft;
		const draft = structuredClone(before);
		change(draft);
		this.busy = true;
		this.problem = "";
		this.draw();
		const result = await ask("save", { draft, rev: this.rev }).catch(() => null);
		this.busy = false;
		if (!result?.saved) {
			this.problem = result?.reason ?? "failed";
			this.check();
		} else {
			this.rev = result.rev;
			if (this.draft === before) {
				Object.assign(this, { draft: result.settings, answer: result.answer, dirty: false, saved: true });
			} else {
				// Typing went on while the request was away: that part stays unsaved.
				this.draft = structuredClone(this.draft);
				change(this.draft);
				this.check();
			}
		}
		this.draw();
	};

	open() {
		void this.load();
		return () => {
			clearTimeout(this.timer);
			this.asked++;
			if (this.dirty && !this.leaving) kept = { draft: this.draft, rev: this.rev };
		};
	}
}

const HubContext = createContext<Hub | null>(null);
export const HubProvider = HubContext.Provider;
export const useHub = (): Hub => useContext(HubContext)!;

/** The page's one hub; the page is drawn again at every change. */
export function useNewHub(): Hub {
	const [hub] = useState(() => new Hub());
	useSyncExternalStore(hub.subscribe, hub.snapshot);
	useEffect(() => hub.open(), [hub]);
	return hub;
}

type Tree = Record<string, unknown>;
export const read = (from: unknown, path: string): unknown => path.split(".").reduce<unknown>((o, key) => (o as Tree | undefined)?.[key], from);
export function write(into: unknown, path: string, value: unknown): void {
	const keys = path.split(".");
	const last = keys.pop()!;
	(read(into, keys.join(".")) as Tree)[last] = value;
}

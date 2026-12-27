// What the owner's screen is told about a draft while it is being typed.

import { idsOf, mapUrl, type Resolved, resolve } from "./channels";
import { colorCss, contrast, onColor } from "./colors";
import { buildConfig, contextOf, type PublicConfig } from "./config";
import type { Lang } from "./i18n";
import { addressLine, MAX, MAX_BRANCHES, sanitize, type Settings, webAddress } from "./settings";

type Fields = Record<string, unknown>;
const fields = (v: unknown): Fields => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Fields) : {});
const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);

/**
 * A verdict for each field that is not empty, by its place in the draft:
 * "branches.0.phones.1.number". It reads the draft and not the clean copy,
 * because cleaning drops empty rows and moves the rest up.
 */
export function checks(raw: unknown, s: Settings): Record<string, Resolved> {
	const out: Record<string, Resolved> = {};
	const look = (path: string, id: string, value: unknown, ctx = {}) => {
		const r = resolve(id, value, ctx);
		if (r.ok || r.why !== "empty") out[path] = r;
	};
	const address = (path: string, value: unknown) => {
		if (typeof value === "string" && value.trim() && !webAddress(value)) out[path] = { ok: false, why: "bad" };
	};
	const draft = fields(raw);
	const business = fields(draft.business);
	const social = fields(business.social);
	for (const id of idsOf("social")) look(`business.social.${id}`, id, social[id]);
	for (const id of ["telegram", "messenger"]) look(`business.${id}`, id, business[id]);
	for (const id of ["logo", "formUrl"]) address(`business.${id}`, business[id]);

	list(draft.branches, MAX_BRANCHES).forEach((one, n) => {
		const b = fields(one);
		const clean = s.branches[n];
		if (!clean) return;
		const ctx = contextOf(s, clean);
		const at = `branches.${n}.`;
		for (const id of ["whatsapp", "sms", "email"]) look(at + id, id, b[id], ctx);
		for (const id of ["page", "formUrl"]) address(at + id, b[id]);
		list(b.phones, MAX.phones).forEach((p, k) => look(`${at}phones.${k}.number`, "phone", fields(p).number, ctx));
		list(b.order, MAX.order).forEach((o, k) => {
			const { ch, url } = fields(o);
			if (idsOf("order").includes(ch as string)) look(`${at}order.${k}.url`, ch as string, url);
		});
	});
	return out;
}

export interface Answer {
	/** The panel as visitors would get it. */
	config: PublicConfig;
	css: string;
	checks: Record<string, Resolved>;
	/** Each branch's map links, for the owner to try; the map apps switched off too. */
	maps: Record<string, string>[];
	/** Whether the text on the main colour is white, and whether the colour is darkened as text. */
	color: { white: boolean; darker: boolean };
}

/** Everything the npm package's screen needs after a change. Saves nothing. */
export function answer(raw: unknown, lang: Lang, siteName = ""): Answer {
	const s = sanitize(raw);
	const { color } = s.design;
	return {
		config: buildConfig(s, lang, siteName),
		css: colorCss(color),
		checks: checks(raw, s),
		maps: s.branches.map((b) => Object.fromEntries(idsOf("navigate").map((id) => [id, mapUrl(id, b.lat, b.lng, addressLine(b))]))),
		color: { white: onColor(color) === "#ffffff", darker: contrast(color, "#ffffff") < 4.5 },
	};
}

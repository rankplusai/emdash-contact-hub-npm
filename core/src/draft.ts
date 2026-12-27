// The directory plugin's draft: what the owner changed and visitors do not see
// yet, and the private link that shows it on the site for an hour.

import type { Host } from "./handlers";
import { load, type Settings, sanitize, save } from "./settings";

const DRAFT_KEY = "state:draft";
const PREVIEW_KEY = "state:preview";
const PREVIEW_MS = 3_600_000;
/** Two people's changes can meet; a third try has never been needed. */
const TRIES = 5;

/** Someone else saved at the same moment, again and again. */
export class Conflict extends Error {}
const conflict = () => new Conflict("Contact Hub: someone else is saving, try again");

/** The draft, or what is live while there is none. */
export async function loadDraft(host: Host): Promise<{ settings: Settings; pending: boolean }> {
	const { settings: live } = await load(host.settings);
	const stored = await host.kv.getVersioned<unknown>(DRAFT_KEY);
	if (!stored) return { settings: live, pending: false };
	const settings = sanitize(stored.value);
	return { settings, pending: JSON.stringify(settings) !== JSON.stringify(live) };
}

/** Changes the draft as it is at this moment; `change` may run again. */
export async function changeDraft(host: Host, change: (s: Settings) => unknown): Promise<Settings> {
	for (let n = 0; n < TRIES; n++) {
		const stored = await host.kv.getVersioned<unknown>(DRAFT_KEY);
		const now = stored ? sanitize(stored.value) : (await load(host.settings)).settings;
		const result = await save(host.kv, stored?.revision ?? null, change(now), DRAFT_KEY);
		if (result.saved) return result.settings;
	}
	throw conflict();
}

export async function discardDraft(host: Host): Promise<void> {
	await host.kv.delete(DRAFT_KEY);
}

export async function publishDraft(host: Host): Promise<void> {
	for (let n = 0; n < TRIES; n++) {
		const { revision } = await load(host.settings);
		const draft = await host.kv.getVersioned<unknown>(DRAFT_KEY);
		if (!draft) return;
		if (!(await save(host.settings, revision, draft.value)).saved) continue;
		// What someone changed in the meantime stays a draft.
		await host.kv.compareAndDelete(DRAFT_KEY, draft.revision);
		return;
	}
	throw conflict();
}

/** Shows the panel to visitors, as the draft has it. */
export async function switchOn(host: Host): Promise<void> {
	await changeDraft(host, (s) => ({ ...s, enabled: true }));
	await publishDraft(host);
}

/** Hides it, and publishes nothing. */
export async function switchOff(host: Host): Promise<void> {
	for (let n = 0; n < TRIES; n++) {
		const { settings, revision } = await load(host.settings);
		if (!(await save(host.settings, revision, { ...settings, enabled: false })).saved) continue;
		if (await host.kv.get(DRAFT_KEY)) await changeDraft(host, (s) => ({ ...s, enabled: false }));
		return;
	}
	throw conflict();
}

// ---------------------------------------------------------------------------
// the private link

const hex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (text: string): Promise<string> => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));

/** The same time for every pair of equal length. */
function equal(a: string, b: string): boolean {
	let differ = a.length ^ b.length;
	for (let i = 0; i < a.length; i++) differ |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return differ === 0;
}

/** A new link; the one before it stops working. */
export async function newPreview(host: Host): Promise<{ token: string; until: number }> {
	const token = hex(crypto.getRandomValues(new Uint8Array(32)));
	const until = Date.now() + PREVIEW_MS;
	await host.kv.set(PREVIEW_KEY, { hash: await sha256(token), until });
	return { token, until };
}

/** The draft for whoever holds the link, or null. */
export async function readDraft(host: Host, token: string): Promise<Settings | null> {
	const stored = await host.kv.get<{ hash?: unknown; until?: unknown }>(PREVIEW_KEY);
	const right = equal(await sha256(token), typeof stored?.hash === "string" ? stored.hash : "");
	return right && typeof stored?.until === "number" && Date.now() < stored.until ? (await loadDraft(host)).settings : null;
}

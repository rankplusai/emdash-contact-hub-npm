// The public JSON routes. The host supplies the storage.

import { colorCss } from "./colors";
import { buildConfig, type PublicConfig } from "./config";
import { readDraft } from "./draft";
import { BUNDLE_VERSION, PANEL_CSS, PANEL_JS } from "./generated/bundle";
import { type Lang, pickLang } from "./i18n";
import { load, type Settings, type Store } from "./settings";

export interface Host {
	settings: Store;
	kv: Store & {
		get<T>(key: string): Promise<T | null>;
		set(key: string, value: unknown): Promise<void>;
		delete(key: string): Promise<boolean>;
	};
	siteName: string;
}

/** What the shell takes: the panel's settings, and its colours as a stylesheet. */
export type PageConfig = PublicConfig & { css: string };

export const CONFIG_CACHE = "public, max-age=60";
export const PANEL_CACHE = "public, max-age=86400";

/** Where the time of the pages' last request is kept; the Setup screen shows it. */
export const SEEN_KEY = "state:loaderSeenAt";
const SEEN_EVERY = 10 * 60 * 1000;

/** Tells the owner the snippet is in place. Never fails the request. */
async function noteLoader(kv: Host["kv"]): Promise<void> {
	try {
		const seen = await kv.get<unknown>(SEEN_KEY);
		const now = Date.now();
		if (typeof seen === "number" && Number.isFinite(seen) && now - seen < SEEN_EVERY) return;
		await kv.set(SEEN_KEY, now);
	} catch {
		// Only a note.
	}
}

/** One value of a request address, which may be relative or malformed. */
function asked(url: string, name: string): string | null {
	try {
		return new URL(url, "http://localhost").searchParams.get(name);
	} catch {
		return null;
	}
}

const pageConfig = (s: Settings, lang: Lang, siteName: string): PageConfig => ({
	...buildConfig(s, lang, siteName),
	css: colorCss(s.design.color),
});

/**
 * The directory build's host shows visitors the message of a failed route, so
 * the storage's own words stay out of it. The cause is for the server's log.
 */
export async function liveSettings(host: Host): Promise<Settings> {
	try {
		return (await load(host.settings)).settings;
	} catch (cause) {
		throw new Error("Contact Hub: the settings could not be read", { cause });
	}
}

export async function configRoute(host: Host, url: string): Promise<{ v: string; enabled: false } | { v: string; enabled: true; cfg: PageConfig }> {
	await noteLoader(host.kv);
	const s = await liveSettings(host);
	if (!s.enabled) return { v: BUNDLE_VERSION, enabled: false };
	return { v: BUNDLE_VERSION, enabled: true, cfg: pageConfig(s, pickLang(asked(url, "lang")), host.siteName) };
}

/**
 * Constants only: nothing the owner or a visitor types ever becomes code.
 *
 * Throws for the address of another version. Caches keep the answer for a day,
 * so during an update this version must not be stored under the next one's
 * address. EmDash marks a failed route no-store, and the loader then does nothing.
 */
export function panelRoute(url: string): { v: string; css: string; js: string } {
	const v = asked(url, "v");
	if (v !== null && v !== BUNDLE_VERSION) throw new Error("Contact Hub: the panel of another version was asked for");
	return { v: BUNDLE_VERSION, css: PANEL_CSS, js: PANEL_JS };
}

/** The draft, for whoever holds the private link. Every refusal reads the same. */
export async function draftRoute(host: Host, url: string): Promise<{ cfg: PageConfig }> {
	const s = await readDraft(host, asked(url, "token") ?? "").catch(() => null);
	if (!s) throw new Error("Contact Hub: this preview has ended");
	return { cfg: pageConfig(s, pickLang(asked(url, "lang")), host.siteName) };
}

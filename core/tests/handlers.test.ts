import { describe, expect, it, vi } from "vitest";
import { changeDraft, discardDraft, loadDraft, newPreview, publishDraft } from "../src/draft";
import { CATALOG } from "../src/generated/catalog.native";
import { BUNDLE_VERSION, PANEL_CSS, PANEL_JS } from "../src/generated/bundle";
import { CONFIG_CACHE, configRoute, draftRoute, type Host, PANEL_CACHE, panelRoute, SEEN_KEY } from "../src/handlers";
import { setCatalog } from "../src/i18n";
import { load } from "../src/settings";
import { type Memory, memory } from "./memory";
import { shop } from "./page";

setCatalog(CATALOG);
type TestHost = Host & { settings: Memory; kv: Memory };
const host = (live?: unknown): TestHost => ({ settings: memory(live === undefined ? {} : { rpch: live }), kv: memory(), siteName: "My site" });
const at = (route: string) => `https://example.com/_emdash/api/plugins/x/${route}`;

describe("config", () => {
	it("says only that the panel is off while it is", async () => {
		expect(await configRoute(host(), at("config?lang=en"))).toEqual({ v: BUNDLE_VERSION, enabled: false });
	});
	it("gives the panel's settings in the language asked for", async () => {
		const answer = await configRoute(host(shop({ business: {} })), at("config?lang=he-IL"));
		expect(answer).toMatchObject({ v: BUNDLE_VERSION, enabled: true, cfg: { lang: "he", dir: "rtl", name: "My site", css: expect.stringContaining("--c:#1a66e8") } });
	});
	it.each(["config", "config?lang=", "config?lang=xx", "config?lang=%E0%A4%A"])("answers in English for %s", async (route) => {
		expect(await configRoute(host(shop()), at(route))).toMatchObject({ cfg: { lang: "en" } });
		expect(await configRoute(host(shop()), `/${route}`)).toMatchObject({ cfg: { lang: "en" } });
	});
	it("never holds what is only a draft", async () => {
		const h = host(shop());
		await changeDraft(h, (s) => ({ ...s, business: { ...s.business, name: "Secret plan" } }));
		expect(JSON.stringify(await configRoute(h, at("config?lang=en")))).not.toContain("Secret plan");
	});
	it("notes at most every ten minutes that a page asked, and no failure of that note is seen", async () => {
		const h = host(shop());
		const set = vi.spyOn(h.kv, "set");
		await configRoute(h, at("config"));
		await configRoute(h, at("config"));
		expect(set.mock.calls).toEqual([[SEEN_KEY, expect.any(Number)]]);
		h.kv.get = async () => { throw new Error("kv: disk /var/db is full"); };
		expect(await configRoute(h, at("config"))).toMatchObject({ enabled: true });
	});
	it("does not pass on the storage's own words", async () => {
		const h = host();
		h.settings.getVersioned = async () => { throw new Error("SQLITE at /var/db"); };
		await expect(configRoute(h, at("config"))).rejects.toThrow(/^Contact Hub: the settings could not be read$/);
	});
});

describe("panel", () => {
	it("gives the script and the styles of this version, and refuses another's address", () => {
		const all = { v: BUNDLE_VERSION, css: PANEL_CSS, js: PANEL_JS };
		expect(panelRoute(at(`panel?v=${BUNDLE_VERSION}`))).toEqual(all);
		expect(panelRoute(at("panel"))).toEqual(all);
		expect(() => panelRoute(at("panel?v=1.0.0-00000000"))).toThrow("another version");
	});
	it("is kept for a day, the settings for a minute", () => {
		expect([CONFIG_CACHE, PANEL_CACHE]).toEqual(["public, max-age=60", "public, max-age=86400"]);
	});
});

describe("the draft", () => {
	it("begins as what visitors see, and changes nothing for them until it is published", async () => {
		const h = host(shop());
		expect(await loadDraft(h)).toEqual({ settings: shop(), pending: false });
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		expect(await loadDraft(h)).toMatchObject({ settings: { credit: true }, pending: true });
		expect((await load(h.settings)).settings.credit).toBe(false);
		await publishDraft(h);
		expect((await load(h.settings)).settings.credit).toBe(true);
		expect(await loadDraft(h)).toMatchObject({ settings: { credit: true }, pending: false });
	});
	it("keeps what someone else changed while it was being published", async () => {
		const h = host(shop());
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		const { compareAndSet } = h.settings;
		h.settings.compareAndSet = async (...args) => {
			const result = await compareAndSet(...args);
			await changeDraft(h, (s) => ({ ...s, main: ["phone"] }));
			return result;
		};
		await publishDraft(h);
		expect((await load(h.settings)).settings).toMatchObject({ credit: true, main: shop().main });
		expect(await loadDraft(h)).toMatchObject({ settings: { credit: true, main: ["phone"] }, pending: true });
	});
	it("can be thrown away", async () => {
		const h = host(shop());
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		await discardDraft(h);
		expect(await loadDraft(h)).toEqual({ settings: shop(), pending: false });
	});
	it("is not pending when a change brings back what is live", async () => {
		const h = host(shop());
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		await changeDraft(h, (s) => ({ ...s, credit: false }));
		expect((await loadDraft(h)).pending).toBe(false);
	});
	it("keeps both of two changes made at the same moment", async () => {
		const h = host(shop());
		await Promise.all([
			changeDraft(h, (s) => ({ ...s, credit: true })),
			changeDraft(h, (s) => ({ ...s, design: { ...s.design, label: "Hi" } })),
		]);
		expect((await loadDraft(h)).settings).toMatchObject({ credit: true, design: { label: "Hi" } });
	});
});

describe("the preview link", () => {
	const ask = (h: Host, token: string, lang = "en") => draftRoute(h, at(`draft?token=${token}&lang=${lang}`));
	const REFUSED = /^Contact Hub: this preview has ended$/;

	it("shows the draft, or what is live when there is none", async () => {
		const h = host(shop());
		const { token, until } = await newPreview(h);
		expect(token).toMatch(/^[0-9a-f]{64}$/);
		expect(until - Date.now()).toBeGreaterThan(3_590_000);
		expect(until - Date.now()).toBeLessThanOrEqual(3_600_000);
		expect(await ask(h, token)).toMatchObject({ cfg: { name: "Tamar" } });
		await changeDraft(h, (s) => ({ ...s, business: { ...s.business, name: "Next" } }));
		expect(await ask(h, token, "he")).toMatchObject({ cfg: { name: "Next", lang: "he", css: expect.any(String) } });
	});
	it("never stores the token itself", async () => {
		const h = host();
		const { token } = await newPreview(h);
		expect(JSON.stringify([...h.kv.values])).not.toContain(token);
	});
	it("refuses a wrong, missing, replaced or expired token in the same words (Review Focus 5)", async () => {
		const h = host(shop());
		await expect(ask(h, "0".repeat(64))).rejects.toThrow(REFUSED);
		const old = await newPreview(h);
		const now = await newPreview(h);
		for (const token of [old.token, "", "x", now.token.slice(1), `${now.token}0`, now.token.toUpperCase().replace(/^[0-9]*/, "A")]) await expect(ask(h, token)).rejects.toThrow(REFUSED);
		await expect(draftRoute(h, at("draft"))).rejects.toThrow(REFUSED);
		expect(await ask(h, now.token)).toBeTruthy();
		vi.useFakeTimers({ now: now.until + 1, toFake: ["Date"] });
		await expect(ask(h, now.token)).rejects.toThrow(REFUSED);
		vi.useRealTimers();
	});
	it("does not pass on the storage's own words", async () => {
		const h = host();
		h.kv.get = async () => { throw new Error("SQLITE at /var/db"); };
		await expect(ask(h, "0".repeat(64))).rejects.toThrow(REFUSED);
	});
});

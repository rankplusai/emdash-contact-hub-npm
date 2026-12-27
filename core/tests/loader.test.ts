// The script on every public page: alone, with a stand-in for the panel, and
// with the real one.

import { describe, expect, it, vi } from "vitest";
import { BUNDLE_VERSION, PANEL_CSS, PANEL_JS } from "../src/generated/bundle";
import { configRoute, type Host, panelRoute } from "../src/handlers";
import { loaderScript, loaderSnippet } from "../src/loader";
import { DIRECTORY_ID } from "./directory-id";
import { memory } from "./memory";
import { open, type Page, settle, shop } from "./page";

const ID = "rankplus-contact-hub";
const API = `/_emdash/api/plugins/${ID}/`;
const INIT = { credentials: "omit", mode: "same-origin" };
type Fetch = (url: string, init?: object) => Promise<Response>;

const answer = (data: unknown, status = 200) => new Response(JSON.stringify({ data }), { status });
const both = (config: unknown, panel: unknown): Fetch => async (url) => answer(url.includes("/config") ? config : panel);
const good = { v: "1", enabled: true, cfg: { lang: "en" } };
const bundle = { v: "1", css: "a{}", js: "window.RPCHEmdash = { start: window.started }" };
const routes = (settings: unknown = shop()): Fetch => {
	const host: Host = { settings: memory({ rpch: settings }), kv: memory(), siteName: "My site" };
	return async (url) => answer(url.includes("/config") ? await configRoute(host, url) : panelRoute(url));
};

/** A page without the loader's style, on which appended scripts run. */
function visit(respond: Fetch, url?: string, lang = "en") {
	const page = open(url, undefined, lang);
	page.doc.head.innerHTML = "";
	const fetched = vi.fn(respond);
	const started = vi.fn();
	Object.assign(page.win, { fetch: fetched, started });
	const rejected = vi.fn();
	process.on("unhandledRejection", rejected);
	return {
		page, fetched, started, rejected,
		urls: () => fetched.mock.calls.map(([asked]) => asked),
		async load(id = ID) {
			page.run(loaderScript(id));
			await settle(30);
			process.off("unhandledRejection", rejected);
		},
	};
}
const head = (page: Page) => page.doc.head.innerHTML;

describe("the five steps", () => {
	it("asks for the settings, loads the panel and hands over the first answer", async () => {
		const { page, fetched, started, load } = visit(both(good, bundle), undefined, 'he&x="1"');
		await load();
		expect(fetched.mock.calls).toEqual([[`${API}config?lang=he%26x%3D%221%22`, INIT], [`${API}panel?v=1`, INIT]]);
		expect(head(page)).toBe('<style id="rpch-style">a{}</style>');
		expect(started).toHaveBeenCalledExactlyOnceWith(good, expect.any(Function));
	});
	it("gives a get() that asks this plugin's own address and no other way", async () => {
		const { fetched, started, load } = visit(both(good, bundle));
		await load();
		const get = started.mock.calls[0]![1] as (route: string) => Promise<unknown>;
		fetched.mockClear().mockImplementation(async () => answer({ a: 1 }));
		expect(await get("draft?token=x")).toEqual({ a: 1 });
		expect(fetched.mock.calls).toEqual([[`${API}draft?token=x`, INIT]]);
		fetched.mockImplementation(async () => answer({ a: 1 }, 500));
		expect(await get("x")).toBeUndefined();
	});
	it("runs once for each plugin id, whatever the page's mark was", async () => {
		const { page, started, fetched, load } = visit(both(good, bundle));
		page.win.__rpchLoader = 1;
		await load();
		await load();
		expect(started).toHaveBeenCalledTimes(1);
		await load(DIRECTORY_ID);
		expect(started).toHaveBeenCalledTimes(2);
		expect(fetched).toHaveBeenCalledTimes(3);
	});
	it("loads the panel for the owner's preview while the plugin is off, and only then", async () => {
		const off = { v: "1", enabled: false };
		const preview = visit(both(off, bundle), "https://example.com/?a=1&contact-hub-preview=x");
		await preview.load();
		expect(preview.started).toHaveBeenCalledExactlyOnceWith(off, expect.any(Function));
		const plain = visit(both(off, bundle), "https://example.com/?a=contact-hub-preview");
		await plain.load();
		expect(plain.fetched).toHaveBeenCalledTimes(1);
		expect(head(plain.page)).toBe("");
	});
	it("lets the panel hear the back button before a router that starts after it", async () => {
		const { page, load } = visit(both(good, { ...bundle, js: "window.RPCHEmdash = { start() {}, back: window.back }" }));
		const heard: string[] = [];
		Object.assign(page.win, { back: () => void heard.push("panel") });
		const loaded = load();
		// Chrome calls the window's own listeners in the order they came, "capture" or not.
		page.win.addEventListener("popstate", () => void heard.push("router"));
		page.win.dispatchEvent(new page.win.PopStateEvent("popstate"));
		await loaded;
		page.win.dispatchEvent(new page.win.PopStateEvent("popstate"));
		expect(heard).toEqual(["router", "panel", "router"]);
		expect(page.errors).toEqual([]);
	});
	it("puts its tag's nonce on what it adds", async () => {
		const { page, load } = visit(both(good, bundle));
		Object.defineProperty(page.doc, "currentScript", { value: { nonce: "r4nd0m" }, configurable: true });
		await load();
		expect(page.$<HTMLStyleElement>("#rpch-style")!.nonce).toBe("r4nd0m");
	});
});

describe("a failure leaves the page as it was", () => {
	it.each<[string, Fetch, number]>([
		["fetch rejects", () => Promise.reject(new Error("offline")), 1],
		["a 404 with an HTML body", async () => new Response("<!doctype html>", { status: 404 }), 1],
		["a 200 with an HTML body", async () => new Response("<!doctype html>"), 1],
		["a 500 with a usable body", async () => answer(good, 500), 1],
		["null", async () => new Response("null"), 1],
		["null data", both(null, bundle), 1],
		["a plugin that is off", both({ v: "1", enabled: false }, bundle), 1],
		["enabled as text", both({ ...good, enabled: "true" }, bundle), 1],
		["a v that is a number", both({ ...good, v: 1 }, { ...bundle, v: 1 }), 1],
		["a v that is a path", both({ ...good, v: "../x" }, bundle), 1],
		["a v with more of an address", both({ ...good, v: "1&x=1" }, bundle), 1],
		["a v that is too long", both({ ...good, v: "a".repeat(41) }, bundle), 1],
		["a panel that is refused", async (url) => (url.includes("/config") ? answer(good) : answer(bundle, 500)), 2],
		["a panel of another version", both(good, { ...bundle, v: "2" }), 2],
		["a panel without css", both(good, { v: "1", js: bundle.js }), 2],
		["a panel whose js is no text", both(good, { ...bundle, js: { a: 1 } }), 2],
	])("%s", async (_, respond, requests) => {
		const { page, fetched, started, rejected, load } = visit(respond);
		const before = page.doc.documentElement.outerHTML;
		await load();
		expect(fetched).toHaveBeenCalledTimes(requests);
		expect(page.doc.documentElement.outerHTML).toBe(before);
		expect(started).not.toHaveBeenCalled();
		expect(rejected).not.toHaveBeenCalled();
	});
});

describe("with the real panel", () => {
	it("shows one panel in the page's language, from this site only", async () => {
		const { page, fetched, urls, load } = visit(routes(), undefined, "he");
		await load();
		expect(urls()).toEqual([`${API}config?lang=he`, `${API}panel?v=${BUNDLE_VERSION}`]);
		expect(page.$("rpch-hub")!.lang).toBe("he");
		expect(page.$("#rpch-style")!.textContent).toBe(PANEL_CSS);
		expect(page.doc.querySelector("script")).toBeNull();
		page.swap("/", undefined, "en");
		await settle();
		expect(urls()[2]).toBe(`${API}config?lang=en`);
		for (const [, init] of fetched.mock.calls) expect(init).toEqual(INIT);
	});
	it("shows one panel when both packages' scripts are on the page", async () => {
		const { page, load } = visit(routes());
		await load(DIRECTORY_ID);
		await load();
		expect(page.$$("rpch-hub, .rpch-sprite, #rpch-style, #rpch-colors")).toHaveLength(4);
	});
});

describe("the text", () => {
	it("is a snippet that names this plugin's address and no other", () => {
		const snippet = loaderSnippet(ID);
		expect(snippet).toBe(`<script is:inline>\n// Contact+ - Contact Hub By Rank+\n${loaderScript(ID)}\n</script>`);
		expect(snippet).toContain(`"/_emdash/api/plugins/${ID}/"`);
		expect(snippet).not.toContain("http");
		expect(snippet.match(/<\/script/gi)).toHaveLength(1);
	});
	it("holds nothing that a later version may want to change", () => {
		// Only that the back button was pressed is passed on; what it means is the panel's to say.
		expect(loaderScript(ID).split('addEventListener("popstate"')).toHaveLength(2);
		expect(loaderScript(ID).replace('addEventListener("popstate"', "")).not.toMatch(/addEventListener|dispatchEvent|astro|\bcfg\b|["'](en|he|ar|ru|de)["']/);
	});
	// 2,000 until it had to pass the back button on, which nothing served later can hear in time.
	it("is small", () => expect(loaderScript(ID).length).toBeLessThanOrEqual(2_100));
	it.each(["", "X", "a b", 'a"', "a/b", "1a", "a</script>"])("takes no other id than EmDash's own: %j", (id) => {
		expect(() => loaderScript(id)).toThrow("invalid plugin id");
	});
	it("does not hold the panel itself", () => expect(loaderScript(ID)).not.toContain(PANEL_JS.slice(0, 60)));
});

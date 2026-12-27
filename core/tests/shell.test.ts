import { describe, expect, it, vi } from "vitest";
import { frameHtml } from "../src/frame";
import { PANEL_JS } from "../src/generated/bundle";
import type { Lang } from "../src/i18n";
import type { Settings } from "../src/settings";
import { cfgOf, open, type Page, settle, shop } from "./page";

const V = "1.0.0-abc";
type Get = (route: string) => Promise<unknown>;
const answerOf = (s: Settings, lang: Lang = "en") => (s.enabled ? { v: V, enabled: true, cfg: cfgOf(s, lang) } : { v: V, enabled: false });
/** Answers as the plugin's routes do. */
const site = (s: Settings) =>
	vi.fn<Get>(async (route) => answerOf(s, new URL(route, "https://x/").searchParams.get("lang") as Lang));

async function start(page: Page, s = shop(), get: Get = site(s)) {
	page.run(PANEL_JS);
	page.win.RPCHEmdash.start(answerOf(s, page.doc.documentElement.lang as Lang), get);
	await settle();
	return page;
}
const FORM = '<main>Page</main><div data-contact-hub-form hidden><form><input name="who"><button>Send</button></form></div>';
const fab = (page: Page) => page.$<HTMLButtonElement>("[data-fab]");
const panelOpen = (page: Page) => !page.$(".rpch-layer")!.hidden;
const tab = (page: Page, view: string) => page.$<HTMLButtonElement>(`.rpch-tabs [data-view="${view}"]`);
/** The panel opens on the choice of a branch; this makes it. */
const openAt = (page: Page, id = "loop") => {
	fab(page)!.click();
	page.$(`[data-branch="${id}"]`)?.click();
};

describe("starting", () => {
	it("puts one panel on the page, and its button opens it", async () => {
		const page = await start(open());
		expect(page.$$("rpch-hub")).toHaveLength(1);
		expect(page.$$(".rpch-sprite")).toHaveLength(1);
		openAt(page);
		expect(panelOpen(page)).toBe(true);
		expect(page.$(".rpch-acts a")!.getAttribute("href")).toBe("tel:+13125550142");
		expect(page.$("#rpch-colors")!.textContent).toContain("--c:#1a66e8");
		expect("RPCH_PREVIEW" in page.win).toBe(false);
	});

	it("happens once, however often the script or start() runs", async () => {
		const page = await start(open());
		page.run(PANEL_JS);
		page.win.RPCHEmdash.start(answerOf(shop()), site(shop()));
		await settle();
		expect(page.$$("rpch-hub, .rpch-sprite, #rpch-colors")).toHaveLength(3);
		fab(page)!.click();
		expect(panelOpen(page)).toBe(true);
	});

	it("uses the frame the server printed, and its text stays for readers", async () => {
		const page = await start(open("https://example.com/", `<main></main>${frameHtml("en", "<article>Loop, Chicago</article>")}`));
		expect(page.$$("rpch-hub")).toHaveLength(1);
		expect(page.$(".rpch-view")!.textContent).toBe("Loop, Chicago");
	});

	it.each([
		undefined, null, "x", {}, { enabled: true }, { enabled: true, cfg: null }, { enabled: true, cfg: {} }, { enabled: true, cfg: { branches: [] } },
		{ enabled: true, cfg: { branches: [{}] } }, { v: V, enabled: true, cfg: { ...cfgOf(shop()), t: null } }, { v: V, enabled: true, cfg: { ...cfgOf(shop()), design: 3 } }, { enabled: false },
	])("changes nothing on the page for the answer %#", async (answer) => {
		const page = open();
		const before = page.doc.documentElement.outerHTML;
		page.run(PANEL_JS);
		page.win.RPCHEmdash.start(answer, site(shop()));
		page.win.RPCHEmdash.start(answer);
		await settle();
		expect(page.doc.documentElement.outerHTML).toBe(before);
		expect(page.errors).toEqual([]);
	});

	it("gives its own style the nonce of the loader's", async () => {
		const page = open();
		page.$<HTMLStyleElement>("#rpch-style")!.nonce = "abc";
		await start(page);
		expect(page.$<HTMLStyleElement>("#rpch-colors")!.nonce).toBe("abc");
	});

	it("shows what an owner typed as text, whatever it looks like", async () => {
		const evil = `</script><img src=x onerror="alert(1)">%s`;
		const s = shop();
		s.business.name = evil;
		s.design.label = evil;
		for (const b of s.branches) Object.assign(b, { name: evil, city: evil, notes: [{ icon: "note", text: evil }] });
		const page = await start(open(), s);
		openAt(page);
		expect(page.$(".rpch-notes li")!.textContent).toBe(evil);
		expect(page.$("#rpch-title")!.textContent).toBe(evil);
		expect(page.$$("rpch-hub img, rpch-hub script, [onerror]")).toEqual([]);
	});
});

describe("the form marked in the layout", () => {
	it("moves into the panel itself, with its listeners", async () => {
		const page = open(undefined, FORM);
		const form = page.$<HTMLFormElement>("form")!;
		const sent = vi.fn((event: Event) => event.preventDefault());
		form.addEventListener("submit", sent);
		await start(page);
		openAt(page);
		tab(page, "form")!.click();
		expect(page.$(".rpch-formslot form")).toBe(form);
		expect(page.$<HTMLElement>("[data-contact-hub-form]")!.hidden).toBe(false);
		expect(page.$<HTMLElement>(".rpch-formslot")!.hidden).toBe(false);
		page.$("form button")!.click();
		expect(sent).toHaveBeenCalledOnce();
	});
	it("goes back to its place before a page swap", async () => {
		const page = await start(open(undefined, `<header></header>${FORM}<footer></footer>`));
		const [marked, body] = [page.$("[data-contact-hub-form]")!, page.doc.body];
		page.swap("/next", FORM);
		expect([marked.parentElement, marked.hidden, marked.nextElementSibling?.tagName]).toEqual([body, true, "FOOTER"]);
		expect(page.$$(".rpch-formslot form")).toHaveLength(1);
		expect(page.$$("form")).toHaveLength(1);
	});
	it("is not offered on a page without one", async () => {
		const page = await start(open(undefined, FORM));
		page.swap("/next");
		openAt(page);
		expect(tab(page, "form")).toBeNull();
		expect(page.$(".rpch-acts")!.textContent).not.toContain("Send a message");
	});
	it("is never taken from where visitors see it", async () => {
		const page = await start(open(undefined, FORM.replace(" hidden", "")));
		expect(page.$("[data-contact-hub-form]")!.parentElement).toBe(page.doc.body);
	});
	it("can be a link to the owner's page", async () => {
		const s = shop({ business: { name: "Tamar", form: "link", formUrl: "/contact/" } });
		const page = await start(open("http://localhost:4321/"), s);
		openAt(page);
		const link = page.$$(".rpch-acts a").find((a) => a.textContent!.includes("Send a message")) as HTMLAnchorElement;
		link.addEventListener("click", (event) => event.preventDefault());
		link.click();
		expect([link.href, link.target]).toEqual(["http://localhost:4321/contact/", ""]);
	});
});

describe("the pages with the button", () => {
	const shownAt = async (rule: string, pages: string[], path: string) => {
		const page = await start(open(`https://example.com${path}`), shop({ open: { rule, pages } }));
		return fab(page) !== null;
	};
	it.each([
		["only", ["/a/"], "/a", true],
		["only", ["/a"], "/a/?x=1#y", true],
		["only", ["/a"], "/b", false],
		["except", ["/a"], "/a/", false],
		["except", ["/a"], "/b", true],
		["only", ["/blog/*"], "/blog/post/", true],
		["only", ["/blog/*"], "/blog", true],
		["only", ["/blog/*"], "/blogs", false],
		["except", ["/*"], "/", false],
		["only", ["/צור-קשר"], "/%D7%A6%D7%95%D7%A8-%D7%A7%D7%A9%D7%A8/", true],
		["only", ["/"], "/", true],
		["only", [], "/", false],
		["all", ["/a"], "/a", true],
	])("%s %j at %s: %s", async (rule, pages, path, shown) => expect(await shownAt(rule, pages, path)).toBe(shown));

	it("are looked at again after a page swap", async () => {
		const page = await start(open("https://example.com/a"), shop({ open: { rule: "only", pages: ["/a"] } }));
		page.swap("/b");
		expect(fab(page)).toBeNull();
		page.swap("/a/");
		expect(fab(page)).not.toBeNull();
	});
});

describe("the accessibility button", () => {
	const add = (page: Page, side: string) => {
		const button = page.doc.createElement("div");
		button.id = "rpwa-widget";
		button.className = `rpwa-pos-${side}`;
		page.doc.body.append(button);
	};
	it("is kept clear of, also when it comes late or goes", async () => {
		const page = open();
		add(page, "right");
		await start(page);
		expect(fab(page)!.style.left).toBe("24px");
		page.$("#rpwa-widget")!.remove();
		await settle();
		expect(fab(page)!.style.right).toBe("24px");
		add(page, "left");
		await settle();
		expect(fab(page)!.style.right).toBe("24px");
		page.$("#rpwa-widget")!.className = "";
		page.$("#rpwa-widget")!.remove();
		add(page, "right");
		await settle();
		expect(fab(page)!.style.left).toBe("24px");
	});
});

describe("a page swap", () => {
	it("while the panel is open leaves the page free, and the panel opens again (Review Focus 1)", async () => {
		const page = await start(open(undefined, FORM));
		openAt(page);
		expect(page.doc.documentElement.classList.contains("rpch-open")).toBe(true);
		page.swap("/next");
		expect(page.$$("[inert]")).toEqual([]);
		expect(page.doc.documentElement.className).toBe("");
		expect(page.doc.body.style.paddingInlineEnd).toBe("");
		expect(panelOpen(page)).toBe(false);
		expect(page.$$("rpch-hub, .rpch-sprite, #rpch-colors, #rpch-style")).toHaveLength(4);
		fab(page)!.click();
		expect(panelOpen(page)).toBe(true);
		expect(page.errors).toEqual([]);
	});

	it("keeps one panel where the server printed another", async () => {
		const page = await start(open());
		page.swap("/next", `<main></main>${frameHtml("en", "<p>x</p>")}`);
		expect(page.$$("rpch-hub")).toHaveLength(1);
		fab(page)!.click();
		expect(panelOpen(page)).toBe(true);
	});

	it("brings the page's language, asked for once", async () => {
		const get = site(shop());
		const page = await start(open(), shop(), get);
		page.swap("/he/", undefined, "he-IL");
		await settle();
		expect([page.$("rpch-hub")!.lang, page.$("rpch-hub")!.dir]).toEqual(["he", "rtl"]);
		page.swap("/", undefined, "en");
		page.swap("/he/", undefined, "he");
		await settle();
		expect(page.$("rpch-hub")!.lang).toBe("he");
		page.swap("/fr/", undefined, "fr");
		await settle();
		expect(page.$("rpch-hub")!.lang).toBe("en");
		expect(get.mock.calls).toEqual([["config?lang=he"]]);
	});

	it("keeps the panel it has when the other language does not come", async () => {
		const page = await start(open(), shop(), async () => { throw new Error("offline"); });
		page.swap("/he/", undefined, "he");
		await settle();
		expect(page.$("rpch-hub")!.lang).toBe("en");
		expect(page.errors).toEqual([]);
	});

	it("opens the panel when the new address asks for it", async () => {
		const page = await start(open());
		page.swap("/next#contact-hub");
		expect(panelOpen(page)).toBe(true);
	});
});

describe("the line at the bottom of the panel", () => {
	it.each([[true, "Powered by Rank+"], [false, undefined]])("credit %s: %s", async (credit, shown) => {
		const page = await start(open(), shop({ credit }));
		openAt(page);
		expect(page.$(".rpch-credit a")?.textContent).toBe(shown);
	});
	it.each([["en", "https://www.rankplus.io/en/"], ["he", "https://www.rankplus.io/"], ["ar", "https://www.rankplus.io/en/"], ["de", "https://www.rankplus.io/en/"]])("leads a visitor of a page in %s to %s", async (lang, url) => {
		const page = open();
		page.doc.documentElement.lang = lang;
		await start(page, shop({ credit: true }));
		openAt(page);
		expect(page.$<HTMLAnchorElement>(".rpch-credit a")!.href).toBe(url);
	});
});

describe("the browser's history on a site with Astro's router", () => {
	const router = async (loaders = 1) => {
		const page = open();
		page.doc.head.insertAdjacentHTML("beforeend", '<meta name="astro-view-transitions-enabled" content="true">');
		page.win.history.replaceState({ index: 0, scrollX: 0, scrollY: 40 }, "");
		const navigated = vi.fn();
		// As the loader does; two of them when both packages' scripts are on the page.
		for (let n = 0; n < loaders; n++) page.win.addEventListener("popstate", (event: unknown) => page.win.RPCHEmdash?.back(event));
		// Astro listens before the panel is there, and loads the page again for any state it finds.
		page.win.addEventListener("popstate", navigated);
		await start(page);
		return { page, navigated };
	};
	const pop = (page: Page, state: unknown) => {
		page.win.history.replaceState(state, "");
		page.win.dispatchEvent(new page.win.PopStateEvent("popstate", { state }));
	};

	it("keeps the router's own notes on the panel's entry", async () => {
		const { page } = await router();
		fab(page)!.click();
		expect(page.win.history.state).toEqual({ index: 0, scrollX: 0, scrollY: 40, rpch: 1 });
	});
	it.each([1, 2])("closes the panel by the back button without loading the page again (%i loaders)", async (loaders) => {
		const { page, navigated } = await router(loaders);
		fab(page)!.click();
		pop(page, { index: 0, scrollX: 0, scrollY: 40 });
		expect(panelOpen(page)).toBe(false);
		expect(navigated).not.toHaveBeenCalled();
		pop(page, { index: 3 });
		expect(navigated).toHaveBeenCalledOnce();
	});
	it("leaves the back button of another script's entry alone", async () => {
		const { page, navigated } = await router();
		// A picture viewer that keeps the router's notes on an entry of its own.
		page.win.history.pushState({ ...page.win.history.state, viewer: 1 }, "");
		pop(page, { index: 0, scrollX: 0, scrollY: 40 });
		expect(navigated).toHaveBeenCalledOnce();
	});
	it("keeps the forward button to a closed panel's entry from loading the page again", async () => {
		const { page, navigated } = await router();
		fab(page)!.click();
		pop(page, { index: 0, scrollX: 0, scrollY: 40 });
		pop(page, { index: 0, scrollX: 0, scrollY: 40, rpch: 1 });
		pop(page, { index: 0, scrollX: 0, scrollY: 40 });
		expect(navigated).not.toHaveBeenCalled();
	});
	it("does not lose the router's notes when a panel opened by the address closes", async () => {
		const page = open("https://example.com/#contact-hub");
		page.win.history.replaceState({ index: 0, scrollX: 0, scrollY: 0 }, "");
		await start(page);
		expect(panelOpen(page)).toBe(true);
		page.$("[data-close]")!.click();
		expect(page.win.location.hash).toBe("");
		expect(page.win.history.state).toEqual({ index: 0, scrollX: 0, scrollY: 0 });
	});
});

describe("the private preview", () => {
	const TOKEN = "a".repeat(64);
	const url = `https://example.com/?contact-hub-preview=${TOKEN}`;
	const named = (name: string, enabled = true) => shop({ enabled, business: { name } });
	/** A site whose draft can change. */
	const drafts = (live: Settings) => {
		const state = { draft: null as Settings | null };
		const get = vi.fn<Get>(async (route) => (route.startsWith("draft?") ? state.draft && { cfg: cfgOf(state.draft) } : answerOf(live)) ?? undefined);
		return { state, get };
	};
	const title = (page: Page) => {
		if (!panelOpen(page)) openAt(page);
		return page.$("#rpch-title")!.textContent;
	};

	it("shows the draft, also while the plugin is off, and follows it", async () => {
		const live = named("Live", false);
		const { state, get } = drafts(live);
		state.draft = named("Draft one");
		const page = await start(open(url), live, get);
		expect(get.mock.calls[0]).toEqual([`draft?token=${TOKEN}&lang=en`]);
		expect(title(page)).toBe("Draft one");
		state.draft = named("Draft two");
		await settle(1200);
		expect(title(page)).toBe("Draft two");
	});
	it("shows the live settings and nothing of the draft when it is refused (Review Focus 5)", async () => {
		const { get } = drafts(named("Live"));
		const page = await start(open(url), named("Live"), get);
		expect(title(page)).toBe("Live");
		await settle(1200);
		expect(get).toHaveBeenCalledOnce();
	});
	it("shows nothing when it is refused and the plugin is off", async () => {
		const { get } = drafts(named("Live", false));
		const page = await start(open(url), named("Live", false), get);
		expect(page.$("rpch-hub")).toBeNull();
	});
	it("waits out a lost connection", async () => {
		const live = named("Live");
		const { state, get } = drafts(live);
		state.draft = named("Draft");
		get.mockImplementationOnce(async () => { throw new Error("offline"); });
		const page = await start(open(url), live, get);
		expect(page.$("rpch-hub")).toBeNull();
		await settle(1200);
		expect(title(page)).toBe("Draft");
	});
	it("ends on the next page", async () => {
		const { state, get } = drafts(named("Live"));
		state.draft = named("Draft");
		const page = await start(open(url), named("Live"), get);
		page.swap("/next");
		expect(title(page)).toBe("Live");
		const asked = get.mock.calls.length;
		await settle(1200);
		expect(get).toHaveBeenCalledTimes(asked);
	});
	it("ignores a token of another shape", async () => {
		const { get } = drafts(named("Live"));
		await start(open("https://example.com/?contact-hub-preview=x"), named("Live"), get);
		expect(get).not.toHaveBeenCalled();
	});
});

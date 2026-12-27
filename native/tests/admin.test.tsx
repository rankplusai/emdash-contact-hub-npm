// @vitest-environment happy-dom
// The settings screen as the owner uses it, with this package's own routes
// behind it.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memory } from "../../core/tests/memory";
import { defaults, sanitize, type Settings } from "../../core/src/settings";
import { pages } from "../src/admin/index";
import { createPlugin } from "../src/index";

// EmDash's server code does not load in a browser; plugin.test.ts runs the real one.
vi.mock("emdash", () => ({ definePlugin: (plugin: unknown) => plugin }));

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const { routes } = createPlugin();
let root: Root;
let box: HTMLElement;
let store: ReturnType<typeof memory>;
let asked: { route: string; body: any }[];
/** Set by a test to answer in place of the server. */
let instead: ((route: string) => Promise<Response> | undefined) | undefined;

const shop = (change: (s: Settings) => void = () => {}): Settings => {
	const s = defaults();
	s.enabled = true;
	s.business.name = "Tamar";
	s.business.country = "US";
	const [first] = s.branches;
	Object.assign(first!, { id: "loop", slug: "loop", name: "Loop", city: "Chicago", tz: "America/Chicago", phones: [{ number: "(312) 555-0142", label: "" }] });
	s.business.mainBranch = "loop";
	s.branches.push({ ...structuredClone(first!), id: "north", slug: "north", name: "North" });
	change(s);
	return sanitize(s);
};
const stored = async () => sanitize((await store.getVersioned<unknown>("rpch"))?.value);

async function show(settings?: Settings, lang = "en") {
	store = memory(settings ? { rpch: settings } : {});
	document.documentElement.lang = lang;
	document.body.innerHTML = '<a id="away" href="/_emdash/admin/content">Content</a><div id="box"></div>';
	box = document.getElementById("box")!;
	root = createRoot(box);
	const Page = pages["/contact-hub"]!;
	await act(async () => root.render(<Page />));
	await act(async () => {});
}

beforeEach(() => {
	asked = [];
	instead = undefined;
	vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
		const route = String(url).split("/").pop()!;
		expect(url).toBe(`/_emdash/api/plugins/rankplus-contact-hub/${route}`);
		expect(new Headers(init.headers).get("X-EmDash-Request")).toBe("1");
		const body = JSON.parse(String(init.body));
		asked.push({ route, body });
		const other = instead?.(route);
		if (other) return other;
		const data = await (routes[route] as any).handler({ input: body, settings: store, kv: memory(), site: { name: "My site" } });
		return new Response(JSON.stringify({ data }), { status: 200 });
	});
});
afterEach(async () => {
	await act(async () => root.unmount());
	vi.useRealTimers();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

const all = <T extends HTMLElement = HTMLElement>(q: string) => [...box.querySelectorAll<T>(q)];
const nameOf = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim();
const button = (name: string) => {
	const found = all<HTMLButtonElement>("button").find((b) => nameOf(b) === name);
	if (!found) throw new Error(`no button "${name}" among: ${all("button").map(nameOf).join(" | ")}`);
	return found;
};
const press = (name: string) => act(async () => button(name).click());
const field = <T extends HTMLElement = HTMLInputElement>(path: string) => box.querySelector<T>(`[data-k="${path}"]`)!;
/** As typing does: through the element's own setter, so that React sees it. */
const type = (path: string, value: string) =>
	act(async () => {
		const el = field(path);
		const proto = el.tagName === "SELECT" ? HTMLSelectElement : el.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
		Object.getOwnPropertyDescriptor(proto.prototype, "value")!.set!.call(el, value);
		el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
	});
const wait = (ms: number) => act(async () => void (await new Promise((done) => setTimeout(done, ms))));
const names = () => all(".rpch-branch .rpch-name").map((el) => el.textContent);
const status = () => box.querySelector(".rpch-bar [role=status]")!.textContent;

describe("our own line and link", () => {
	it("shows the line until the owner says no", async () => {
		await show();
		await press("Design");
		expect([field("credit=true").checked, field("credit=false").checked]).toEqual([true, false]);
		await act(async () => field("credit=false").click());
		await press("Save");
		expect((await stored()).credit).toBe(false);
	});
	it.each([["en", "https://www.rankplus.io/en/"], ["he", "https://www.rankplus.io/"], ["ru", "https://www.rankplus.io/en/"]])("links to our site for a reader of %s", async (lang, url) => {
		await show(shop(), lang);
		await act(async () => all(".rpch-tabs button").at(-1)!.click());
		expect(box.querySelector(".rpch-by a")!.getAttribute("href")).toBe(url);
	});
});

describe("by keyboard and by ear", () => {
	it("says which day each time is for", async () => {
		const s = shop();
		s.branches[0]!.hours[1] = [["09:00", "13:00"], ["16:00", "20:00"]];
		await show(s);
		await press("Loop");
		expect(nameOf(field("hours.1.0.0"))).toBe("Opens at (Monday)");
		expect(nameOf(field("hours.1.1.1"))).toBe("Closes at (Monday)");
		expect(button("Remove these hours (Monday)")).toBeTruthy();
	});
	it("calls a test link a link also while it has no address, so that its name is read", async () => {
		await show();
		await press("Channels");
		const tests = [...box.querySelectorAll('a[aria-label^="Test: "]')];
		const empty = tests.filter((a) => !a.hasAttribute("href"));
		expect(empty.length).toBeGreaterThan(0);
		for (const a of empty) expect([a.getAttribute("role"), a.getAttribute("aria-disabled")], a.getAttribute("aria-label")!).toEqual(["link", "true"]);
	});
	it("goes to the list's title when a branch is left or deleted", async () => {
		vi.stubGlobal("confirm", () => true);
		await show(shop());
		await press("North");
		await press("All branches");
		expect(document.activeElement?.textContent).toBe("Branches");
		await press("North");
		await press("Delete branch");
		expect(document.activeElement?.textContent).toBe("Branches");
		await press("Save");
	});
	it("asks for the time zone while there is no country", async () => {
		const s = shop();
		s.business.country = s.branches[0]!.country = "";
		s.branches[0]!.tz = "UTC";
		await show(s);
		await press("Loop");
		expect(box.textContent).toContain("Choose the time zone of this branch");
		expect(field<HTMLSelectElement>("branches.0.tz").options.length).toBeGreaterThan(300);
	});
});

describe("editing", () => {
	it("starts from what is stored, with nothing to save", async () => {
		await show(shop());
		expect(names()).toEqual(["Loop", "North"]);
		expect(status()).toBe("Everything is saved");
		expect(button("Save").disabled).toBe(true);
	});

	it("saves what was typed, and only when asked", async () => {
		await show(shop());
		await type("business.name", "Tamar Bakery");
		expect(status()).toBe("Changes not saved yet");
		expect((await stored()).business.name).toBe("Tamar");
		await press("Save");
		expect((await stored()).business.name).toBe("Tamar Bakery");
		expect(status()).toBe("Saved. The changes are on your site.");
		expect(button("Save").disabled).toBe(true);
	});

	it("saves a second time over its own first save", async () => {
		await show(shop());
		for (const name of ["One", "Two"]) {
			await type("business.name", name);
			await press("Save");
		}
		expect((await stored()).business.name).toBe("Two");
	});

	it("moves branches, keeps the keyboard's place, and saves the order", async () => {
		await show(shop());
		button("Move North up").focus();
		await press("Move North up");
		expect(names()).toEqual(["North", "Loop"]);
		// "Up" is off for the first branch now.
		expect(nameOf(document.activeElement!)).toBe("Move North down");
		await press("Save");
		expect((await stored()).branches.map((b) => b.id)).toEqual(["north", "loop"]);
	});

	it("adds, copies, hides and deletes branches", async () => {
		await show(shop());
		await press("Add branch");
		await type("branches.2.name", "West");
		await press("All branches");
		await act(async () => all(".rpch-branch")[1]!.querySelectorAll<HTMLButtonElement>("button").forEach((b) => nameOf(b) === "Duplicate" && b.click()));
		await press("All branches");
		expect(names()).toEqual(["Loop", "North", "North (copy)", "West"]);
		await act(async () => all(".rpch-branch")[1]!.querySelectorAll<HTMLButtonElement>("button").forEach((b) => nameOf(b) === "Hide" && b.click()));
		await act(async () => all(".rpch-branch")[3]!.querySelector<HTMLButtonElement>(".rpch-name")!.click());
		vi.stubGlobal("confirm", () => true);
		await press("Delete branch");
		await press("Save");
		const { branches } = await stored();
		expect(branches.map((b) => [b.id, b.slug, b.hidden])).toEqual([["loop", "loop", false], ["north", "north", true], ["north-2", "north-2", false]]);
	});

	it("keeps a branch when the owner thinks again", async () => {
		await show(shop());
		await act(async () => all(".rpch-branch")[1]!.querySelector<HTMLButtonElement>(".rpch-name")!.click());
		vi.stubGlobal("confirm", () => false);
		await press("Delete branch");
		await press("All branches");
		expect(names()).toEqual(["Loop", "North"]);
	});

	it("edits a day's hours, reads times as people write them, and copies them to other days", async () => {
		await show(shop());
		await act(async () => all<HTMLButtonElement>(".rpch-name")[0]!.click());
		await act(async () => field("open.1").click());
		await type("hours.1.0.0", "730");
		await act(async () => void field("hours.1.0.0").dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
		expect(field("hours.1.0.0").value).toBe("07:30");
		await type("hours.1.0.1", "nonsense");
		await act(async () => void field("hours.1.0.1").dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
		expect(field("hours.1.0.1").value).toBe("17:00");
		await act(async () => field("copy.1").click());
		await press("Tuesday");
		await press("Copy hours");
		await press("Save");
		const { hours } = (await stored()).branches[0]!;
		expect(hours.slice(0, 4)).toEqual([[], [["07:30", "17:00"]], [["07:30", "17:00"]], []]);
	});

	it("gives a new branch's clock the country's, and names its link after it", async () => {
		await show();
		await type("business.country", "IL");
		await act(async () => all<HTMLButtonElement>(".rpch-name")[0]!.click());
		await type("branches.0.name", "Old Town");
		await act(async () => void field("branches.0.name").dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
		expect(field("branches.0.slug").value).toBe("old-town");
		await press("Save");
		expect((await stored()).branches[0]).toMatchObject({ tz: "Asia/Jerusalem", slug: "old-town", id: "main" });
	});

	it("adds and removes phones, services, notes and dates", async () => {
		await show(shop());
		await act(async () => all<HTMLButtonElement>(".rpch-name")[0]!.click());
		await press("Add another phone");
		expect(document.activeElement).toBe(field("branches.0.phones.1.label"));
		await type("branches.0.phones.1.number", "(312) 555-0143");
		// Arrow keys change a closed list on some systems, so choosing alone adds nothing.
		await type("add.order", "wolt");
		await type("add.order", "orderlink");
		expect(all('[data-k^="branches.0.order."]')).toEqual([]);
		await press("Add a service…");
		await type("branches.0.order.0.url", "https://example.com/order");
		await press("Add a note");
		await type("branches.0.notes.0.text", "Parking behind the shop");
		await press("Add a date");
		await type("branches.0.special.0.date", "2099-12-25");
		await press("Save");
		expect((await stored()).branches[0]).toMatchObject({
			phones: [{ number: "(312) 555-0142" }, { number: "(312) 555-0143" }],
			order: [{ ch: "orderlink", url: "https://example.com/order" }],
			notes: [{ icon: "note", text: "Parking behind the shop" }],
			special: [{ date: "2099-12-25", ranges: [] }],
		});
	});
});

describe("the checks while typing", () => {
	it("tell what a number does, a quarter of a second later, without saving", async () => {
		await show(shop());
		await press("Channels");
		asked = [];
		await type("branches.0.whatsapp", "31255501");
		await type("branches.0.whatsapp", "(312) 555-0142");
		await wait(320);
		expect(asked.map(({ route }) => route)).toEqual(["check"]);
		expect(box.querySelector(`[id="fb-branches.0.whatsapp"]`)!.textContent).toContain("Will dial \u2066+13125550142\u2069");
		expect(all<HTMLAnchorElement>("a").find((a) => nameOf(a) === "Test: WhatsApp")!.href).toBe("https://wa.me/13125550142");
		expect((await stored()).branches[0]!.whatsapp).toBe("");
	});

	it("say what is wrong, on the field", async () => {
		await show(shop());
		await press("Channels");
		await type("business.social.instagram", "https://example.com/x");
		await wait(320);
		expect(field("business.social.instagram").getAttribute("aria-invalid")).toBe("true");
		expect(box.querySelector(`[id="fb-business.social.instagram"]`)!.textContent).toContain("This link is not from Instagram.");
	});

	it("let the last answer win", async () => {
		await show(shop());
		let release = () => {};
		let calls = 0;
		instead = (route) => {
			if (route !== "check" || calls++) return undefined;
			return new Promise((done) => {
				release = () => done(new Response(JSON.stringify({ data: { config: null, checks: {}, maps: [], color: {}, css: "" } })));
			});
		};
		await press("Channels");
		await type("branches.0.whatsapp", "1");
		await wait(320);
		await type("branches.0.whatsapp", "(312) 555-0142");
		await wait(320);
		await act(async () => release());
		expect(box.querySelector(`[id="fb-branches.0.whatsapp"]`)!.textContent).toContain("Works.");
	});
});

describe("saving that does not go well", () => {
	it("tells that someone else saved, and writes nothing over it", async () => {
		await show(shop());
		await type("business.name", "Mine");
		await store.compareAndSet("rpch", (await store.getVersioned("rpch"))!.revision, shop((s) => void (s.business.name = "Theirs")));
		await press("Save");
		expect((await stored()).business.name).toBe("Theirs");
		expect(box.querySelector("[role=alert]")!.textContent).toContain("Someone else saved");
		expect(field("business.name").value).toBe("Mine");
		await press("Load what is stored");
		expect(field("business.name").value).toBe("Theirs");
		expect(status()).toBe("Everything is saved");
	});

	it("keeps the work when the site does not answer", async () => {
		await show(shop());
		await type("business.name", "Mine");
		instead = async () => new Response("no", { status: 500 });
		await press("Save");
		expect(box.querySelector("[role=alert]")!.textContent).toBe("That did not work. Check your connection and try again.");
		expect(field("business.name").value).toBe("Mine");
		instead = undefined;
		await press("Save");
		expect((await stored()).business.name).toBe("Mine");
		expect(box.querySelector("[role=alert]")).toBeNull();
	});

	it("keeps what is typed while a save is on its way", async () => {
		await show(shop());
		await type("business.name", "One");
		let release = () => {};
		instead = (route) => {
			if (route !== "save") return undefined;
			const body = asked.at(-1)!.body;
			return new Promise((done) => {
				release = async () => done(new Response(JSON.stringify({ data: await (routes.save as any).handler({ input: body, settings: store, kv: memory(), site: { name: "" } }) })));
			});
		};
		await press("Save");
		await type("business.name", "One and more");
		await act(async () => release());
		await wait(10);
		expect(field("business.name").value).toBe("One and more");
		expect(status()).toBe("Changes not saved yet");
		instead = undefined;
		await press("Save");
		expect((await stored()).business.name).toBe("One and more");
	});

	it("offers another try when the settings cannot be read", async () => {
		instead = async () => new Response("no", { status: 500 });
		await show(shop());
		expect(box.querySelector("[role=alert]")!.textContent).toContain("That did not work.");
		instead = undefined;
		await press("Try again");
		expect(names()).toEqual(["Loop", "North"]);
	});
});

describe("showing and hiding the hub", () => {
	it("is one press on a fresh install, and saves what was typed too", async () => {
		await show();
		expect(box.textContent).toContain("Visitors do not see the contact hub yet.");
		await type("business.name", "Tamar");
		await press("Show it on my site");
		expect(await stored()).toMatchObject({ enabled: true, business: { name: "Tamar" } });
		expect(box.textContent).not.toContain("Visitors do not see the contact hub yet.");
		await press("Setup");
		await press("Hide it from my site");
		expect((await stored()).enabled).toBe(false);
	});

	it("stays off when that save fails", async () => {
		await show();
		instead = async () => new Response("no", { status: 500 });
		await press("Show it on my site");
		expect(box.textContent).toContain("Visitors do not see the contact hub yet.");
	});
});

describe("leaving with unsaved work", () => {
	const leave = () => {
		const event = new MouseEvent("click", { bubbles: true, cancelable: true });
		document.getElementById("away")!.dispatchEvent(event);
		return event;
	};
	it("asks first, and stays when the owner says no", async () => {
		await show(shop());
		const confirm = vi.fn(() => false);
		vi.stubGlobal("confirm", confirm);
		leave();
		expect(confirm).not.toHaveBeenCalled();
		await type("business.name", "Mine");
		expect(leave().defaultPrevented).toBe(true);
		expect(confirm).toHaveBeenCalledOnce();
		const closing = new Event("beforeunload", { cancelable: true });
		window.dispatchEvent(closing);
		expect(closing.defaultPrevented).toBe(true);
		await press("Save");
		leave();
		expect(confirm).toHaveBeenCalledOnce();
	});

	it("keeps the work for a return by the browser's back button", async () => {
		await show(shop());
		await type("business.name", "Mine");
		await act(async () => root.unmount());
		const kept = store;
		root = createRoot(box);
		const Page = pages["/contact-hub"]!;
		store = kept;
		await act(async () => root.render(<Page />));
		await act(async () => {});
		expect(field("business.name").value).toBe("Mine");
		expect(status()).toBe("Changes not saved yet");
		await press("Save");
		expect((await stored()).business.name).toBe("Mine");
	});

	it("forgets it when the owner chose to leave", async () => {
		await show(shop());
		await type("business.name", "Mine");
		vi.stubGlobal("confirm", () => true);
		expect(leave().defaultPrevented).toBe(false);
		await act(async () => root.unmount());
		root = createRoot(box);
		const Page = pages["/contact-hub"]!;
		await act(async () => root.render(<Page />));
		await act(async () => {});
		expect(field("business.name").value).toBe("Tamar");
	});
});

describe("every screen", () => {
	const SCREENS = { en: ["Branches", "Channels", "Ways to open", "Design", "Setup"] };
	it.each(["en", "he", "ar", "ru", "de"])("opens in %s, with a name for every control and an id only once", async (lang) => {
		await show(shop((s) => {
			s.branches[0]!.special = [{ date: "2099-12-25", to: "", label: "", ranges: [["09:00", "13:00"]] }];
			s.branches[0]!.notes = [{ icon: "note", text: "x" }];
			s.branches[0]!.order = [{ ch: "orderlink", url: "https://example.com", label: "x" }];
			s.open.rule = "only";
			s.business.form = "link";
		}), lang);
		const rtl = ["he", "ar"].includes(lang);
		expect(box.querySelector(".rpch-app")!.getAttribute("dir")).toBe(rtl ? "rtl" : "ltr");
		const tabs = all<HTMLButtonElement>(".rpch-tabs button");
		if (lang === "en") expect(tabs.map(nameOf)).toEqual(SCREENS.en);
		else expect(tabs.map(nameOf).join()).not.toBe(SCREENS.en.join());
		const look = () => {
			for (const el of all("input, select, textarea, button, a[href]")) {
				const label = el.getAttribute("aria-label") ?? el.closest("label")?.textContent ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent;
				expect(label?.trim(), el.outerHTML).toBeTruthy();
			}
			const ids = all("[id]").map((el) => el.id);
			expect(ids.filter((id, n) => ids.indexOf(id) !== n)).toEqual([]);
		};
		for (const tab of tabs) {
			await act(async () => tab.click());
			look();
		}
		await act(async () => tabs[0]!.click());
		await act(async () => all<HTMLButtonElement>(".rpch-name")[0]!.click());
		look();
	});

	it("shows what the owner typed as text", async () => {
		await show(shop());
		await act(async () => all<HTMLButtonElement>(".rpch-name")[0]!.click());
		await type("branches.0.name", '<img src=x onerror="alert(1)">');
		await press("All branches");
		expect(box.querySelector("img[src=x]")).toBeNull();
		expect(names()[0]).toContain("<img");
	});
});

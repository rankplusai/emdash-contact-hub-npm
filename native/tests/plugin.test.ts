import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Answer } from "../../core/src/checks";
import { CONFIG_CACHE, PANEL_CACHE } from "../../core/src/handlers";
import { loaderScript } from "../../core/src/loader";
import { defaults, type Settings } from "../../core/src/settings";
import { PLUGIN_ID, PLUGIN_VERSION } from "../../core/src/version";
import pkg from "../package.json";
import type { Answers, Saved } from "../src/api";
import { contactHub, createPlugin } from "../src/index";
import { ADMIN, createHost, EDITOR } from "./host";

let host: Awaited<ReturnType<typeof createHost>>;

beforeEach(async () => {
	host = await createHost(createPlugin());
});
afterEach(async () => {
	vi.restoreAllMocks();
	await host.dispose();
});

const data = async (route: string) => ((await (await host.request(route)).json()) as { data: any }).data;
const load = () => host.admin<Answers["load"]>("load");
const save = (draft: unknown, rev: string | null) => host.admin<Saved>("save", { draft, rev });

/** A shop in Chicago, as the screen would send it. */
function shop(change: (s: Settings) => void = () => {}): Settings {
	const s = defaults();
	s.enabled = true;
	s.business.name = "Example Bakery";
	s.business.country = "US";
	Object.assign(s.branches[0]!, {
		name: "Loop", slug: "loop", street: "1 State St", city: "Chicago", region: "IL", postal: "60601", tz: "America/Chicago",
		phones: [{ number: "(312) 555-0100", label: "" }],
	});
	change(s);
	return s;
}

it("has one id and one version everywhere", () => {
	expect(contactHub()).toMatchObject({ id: PLUGIN_ID, version: PLUGIN_VERSION, format: "native", entrypoint: pkg.name, adminEntry: `${pkg.name}/admin` });
	expect(createPlugin()).toMatchObject({ id: PLUGIN_ID, version: PLUGIN_VERSION });
	expect(pkg.version).toBe(PLUGIN_VERSION);
});

describe("on the pages", () => {
	const loader = { kind: "inline-script", placement: "body:end", code: loaderScript(PLUGIN_ID), key: PLUGIN_ID };

	it.each(["/", "/blog/x"])("adds the loader at the end of %s, and nothing else while the hub is off", async (path) => {
		expect(await host.fragments(path)).toEqual([loader]);
	});

	it("adds the panel's frame with the branches as text once it is on", async () => {
		await save(shop(), null);
		const [frame, script] = await host.fragments("/blog/x");
		expect(script).toEqual(loader);
		expect(frame).toMatchObject({ kind: "html", placement: "body:end" });
		const html = (frame as { html: string }).html;
		expect(html).toMatch(/^<rpch-hub id="rpch-root" class="rpch" dir="ltr" lang="en">/);
		for (const text of ["Loop", "1 State St, Chicago, IL 60601", 'href="tel:+13125550100"']) expect(html).toContain(text);
	});

	it("escapes what the owner typed", async () => {
		await save(shop((s) => {
			s.branches[0]!.name = `<img src=x onerror="alert(1)">Loop`;
			s.branches[0]!.notes = [{ icon: "note", text: `"><script>alert(1)</script>` }];
		}), null);
		const html = ((await host.fragments("/"))[0] as { html: string }).html;
		expect(html).toContain("Loop");
		expect(html).not.toMatch(/<img|<script|onerror="/);
	});

	it("writes them in the page's language", async () => {
		await save(shop(), null);
		expect(((await host.fragments("/he/", "he-IL"))[0] as { html: string }).html).toContain('dir="rtl" lang="he"');
	});

	it.each(["/_emdash/admin/", "/_emdash/api/x"])("adds nothing to EmDash's own %s", async (path) => {
		await save(shop(), null);
		expect(await host.fragments(path)).toEqual([]);
	});

	it("still adds the loader when the settings cannot be read", async () => {
		const plugin = createPlugin();
		const hook = plugin.hooks["page:fragments"] as { handler: (event: unknown, ctx: unknown) => Promise<unknown> };
		const broken = { getVersioned: () => Promise.reject(new Error("disk")) };
		expect(await hook.handler({ page: { path: "/", url: "https://www.example.com/" } }, { settings: broken, kv: broken, site: {} })).toEqual([loader]);
	});

	it("describes the branches for search engines on the home page", async () => {
		expect(await host.metadata("/")).toEqual([]);
		await save(shop(), null);
		expect(JSON.stringify(await host.metadata("/"))).toContain("1 State St");
		expect(await host.metadata("/blog/x")).toEqual([]);
	});

	it("needs the one capability it asks for", async () => {
		expect(createPlugin().capabilities).toEqual(["hooks.page-fragments:register"]);
		expect(createPlugin().allowedHosts).toEqual([]);
	});
});

describe("the public routes", () => {
	it("are the settings and the panel, and nothing of the owner's screen", () => {
		const { routes } = createPlugin();
		expect(Object.keys(routes)).toEqual(["config", "panel", "load", "check", "save"]);
		expect(routes.config).toMatchObject({ public: true, methods: ["GET"], cacheControl: CONFIG_CACHE });
		expect(routes.panel).toMatchObject({ public: true, methods: ["GET"], cacheControl: PANEL_CACHE });
		for (const name of ["load", "check", "save"]) {
			expect(routes[name]).toMatchObject({ permission: "plugins:manage", methods: ["POST"] });
			expect(routes[name]).not.toHaveProperty("public");
		}
	});

	it("answer as the loader reads them, and may be cached", async () => {
		expect(await data("config")).toEqual({ v: expect.stringMatching(/^1\.0\.1-/), enabled: false });
		await save(shop(), null);
		expect(await data("config?lang=he")).toMatchObject({ enabled: true, cfg: { lang: "he", name: "Example Bakery" } });
		expect(await data("panel")).toMatchObject({ css: expect.stringContaining("rpch"), js: expect.stringContaining("RPCHEmdash") });
		expect((await host.request("panel")).headers.get("cache-control")).toBe(PANEL_CACHE);
	});
});

it("answers an address of another version's panel with not found, and logs no error", async () => {
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	const response = await host.request("panel?v=0.0.1");
	expect(response.status).toBe(404);
	expect(response.headers.get("cache-control")).toContain("no-store");
	expect(error).not.toHaveBeenCalled();
});

describe("the owner's routes", () => {
	it.each(["load", "check", "save"])("%s is for signed-in people who may manage plugins", async (route) => {
		const init = { method: "POST", headers: { "Content-Type": "application/json", "X-EmDash-Request": "1" }, body: "{}" };
		expect((await host.request(route, init)).status).toBe(401);
		expect((await host.request(route, init, EDITOR)).status).toBe(403);
		expect((await host.request(route, init, ADMIN)).status).toBe(200);
	});

	it("load gives the settings, their revision and what they look like", async () => {
		expect(await load()).toMatchObject({ settings: defaults(), rev: null, seen: null, answer: { config: { name: "Example Site" }, checks: {} } });
		await data("config");
		expect((await load()).seen).toBeGreaterThan(Date.now() - 60_000);
	});

	it("save cleans, stores and answers the new revision", async () => {
		const saved = await save({ ...shop(), extra: "x" }, null);
		expect(saved).toMatchObject({ saved: true, rev: expect.any(String), settings: shop() });
		expect(await load()).toMatchObject({ settings: shop(), rev: (saved as { rev: string }).rev });
	});

	it("save refuses an old revision and writes nothing", async () => {
		const first = (await save(shop(), null)) as { rev: string };
		await save(shop((s) => void (s.business.name = "Second")), first.rev);
		expect(await save(shop((s) => void (s.business.name = "Third")), first.rev)).toEqual({ saved: false, reason: "changed" });
		expect(await save(shop((s) => void (s.business.name = "Third")), null)).toEqual({ saved: false, reason: "changed" });
		expect((await load()).settings.business.name).toBe("Second");
	});

	it("save says when it is more than can be stored, and writes nothing", async () => {
		const text = "x".repeat(500);
		const huge = shop((s) => {
			s.branches = Array.from({ length: 200 }, (_, n) => ({
				...structuredClone(s.branches[0]!), id: `b${n}`, slug: `b${n}`, message: text,
				notes: Array.from({ length: 12 }, () => ({ icon: "note" as const, text })),
				order: Array.from({ length: 12 }, () => ({ ch: "orderlink", url: `https://example.com/${text}`, label: "x" })),
			}));
		});
		expect(await save(huge, null)).toEqual({ saved: false, reason: "long" });
		expect((await load()).rev).toBeNull();
	});

	it.each([[undefined], ["text"], [[1]], [{ rev: 7 }]])("save takes nothing for settings that are not: %j", async (body) => {
		const before = await save(shop(), null);
		const init = { method: "POST", headers: { "Content-Type": "application/json", "X-EmDash-Request": "1" }, ...(body !== undefined && { body: JSON.stringify(body) }) };
		const answer = (await (await host.request("save", init, ADMIN)).json()) as { data?: Saved };
		expect(answer.data?.saved ?? false).toBe(false);
		expect((await load()).rev).toBe((before as { rev: string }).rev);
	});

	it("store nothing when the request holds no settings", async () => {
		const first = await save(shop(), null);
		if (!first.saved) throw new Error("not saved");
		const before = (await load()).settings;
		for (const draft of [undefined, null, "", "x", 1, []]) expect(await save(draft, first.rev), JSON.stringify(draft)).toEqual({ saved: false, reason: "bad" });
		for (const body of [{}, { draft: before, rev: 5 }]) expect(await host.admin("save", body)).toEqual({ saved: false, reason: "bad" });
		expect((await load()).settings).toEqual(before);
	});

	it("check gives verdicts and the preview in the language asked for, without writing", async () => {
		const draft = shop((s) => {
			s.branches[0]!.whatsapp = "12";
			s.design.color = "#ffd84d";
		});
		const answer = await host.admin<Answer>("check", { draft, lang: "he" });
		expect(answer.checks["branches.0.phones.0.number"]).toMatchObject({ ok: true, url: "tel:+13125550100" });
		expect(answer.checks["branches.0.whatsapp"]).toMatchObject({ ok: false });
		expect(answer.config).toMatchObject({ lang: "he", name: "Example Bakery" });
		expect(answer.color).toEqual({ white: false, darker: true });
		expect((await load()).rev).toBeNull();
	});
});

it("has one page in the admin, drawn by its own React screen", async () => {
	const { plugins } = await host.runtime.getManifest();
	expect(plugins[PLUGIN_ID]).toMatchObject({ adminMode: "react", adminPages: [{ path: "/contact-hub", label: "Contact Hub", icon: "address-book" }] });
	expect(contactHub().adminPages).toEqual(plugins[PLUGIN_ID]!.adminPages);
});

it("contacts nothing", async () => {
	const fetch = vi.spyOn(globalThis, "fetch");
	await save(shop(), null);
	await data("config");
	await data("panel");
	await host.fragments("/");
	expect(fetch).not.toHaveBeenCalled();
});

import { describe, expect, it } from "vitest";
import { addressLine, blankBranch, defaults, load, mainIndex, type Settings, sanitize, save, TooBig, visible, webAddress } from "../src/settings";
import { memory } from "./memory";
import { fromWordPress, typedInWordPress, wp } from "./wordpress";

const branch = (change: object) => sanitize({ branches: [{ ...blankBranch("a"), ...change }] }).branches[0]!;

describe("the sanitizer", () => {
	it.each((wp.cases.sanitize as any[]).map((c, n) => [n, c] as const))("answers as WordPress does, case %s", (_, c) => {
		const typed = typedInWordPress(c.in);
		const s = sanitize(typed);
		// The one difference: with no answer from the owner the credit is on here, and off on WordPress.
		const credit = (typed as any)?.credit === undefined ? { credit: true } : {};
		expect(s).toEqual({ ...fromWordPress(c.out), ...credit });
		expect(sanitize(s)).toEqual(s);
	});

	it("starts switched off, with one empty branch and the line at the bottom of the panel", () => {
		const s = defaults();
		expect(sanitize(undefined)).toEqual(s);
		expect([s.enabled, s.credit, s.branches.length, s.business.mainBranch]).toEqual([false, true, 1, "main"]);
	});

	it("leaves that line out once the owner said no", () => {
		expect(sanitize({ credit: false }).credit).toBe(false);
		expect(sanitize(sanitize({ credit: false })).credit).toBe(false);
		expect(sanitize({ enabled: true }).credit).toBe(true);
	});

	it("reads own values only", () => {
		const s = sanitize(JSON.parse('{"__proto__":{"enabled":true,"credit":false},"business":{"__proto__":{"name":"x"},"social":{"__proto__":{"instagram":"@x"}}},"constructor":1}'));
		expect(s).toEqual(defaults());
		expect(({} as any).enabled).toBeUndefined();
	});

	it.each([
		["/contact/", "/contact/"],
		[" https://example.com/logo.png?v=1 ", "https://example.com/logo.png?v=1"],
		["/יצירת-קשר", "/יצירת-קשר"],
		// A phone writes the first letter of a field as a capital; hub.js opens "https:" only.
		["Https://example.com/Contact", "https://example.com/Contact"],
		["//evil.example/x", ""],
		["/\\evil.example", ""],
		["/\t/evil.example", ""],
		["http://example.com/x", ""],
		["javascript:alert(1)", ""],
		["data:image/svg+xml,x", ""],
		["https://user@example.com/", ""],
		["https://example.com/a b", ""],
		['https://example.com/"x', ""],
		["https://", ""],
		["contact", ""],
		[7, ""],
	])("takes an address %j as %j", (value, kept) => {
		// A tab is dropped while typing is cleaned; what is left is "//evil.example".
		expect(webAddress(value)).toBe(kept);
		const s = sanitize({ business: { logo: value, formUrl: value }, branches: [{ page: value, formUrl: value }] });
		expect([s.business.logo, s.business.formUrl, s.branches[0]!.page, s.branches[0]!.formUrl]).toEqual([kept, kept, kept, kept]);
	});

	it("knows the ways to a form", () => {
		const forms = (v: unknown) => [sanitize({ business: { form: v } }).business.form, branch({ form: v }).form];
		expect(forms("site")).toEqual(["site", "site"]);
		expect(forms("link")).toEqual(["link", "link"]);
		expect(forms("none")).toEqual(["", "none"]);
		expect(forms("cf7:5")).toEqual(["", ""]);
	});

	it("keeps page rules as paths", () => {
		const pages = sanitize({ open: { rule: "only", pages: ["/a/", "/a/", "https://example.com/b?x#y", "c", "//d", 5, "/blog/*", null] } }).open.pages;
		expect(pages).toEqual(["/a/", "/b", "/blog/*"]);
	});

	it("knows the clock and the first day of the week", () => {
		const read = (business: object) => {
			const b = sanitize({ business }).business;
			return [b.clock, b.weekStart];
		};
		expect(read({ clock: "12", weekStart: "1" })).toEqual(["12", "1"]);
		expect(read({ clock: "13", weekStart: 1 })).toEqual(["auto", "1"]);
		expect(read({ weekStart: "3" })).toEqual(["auto", "auto"]);
	});

	it("takes only time zones a browser knows", () => {
		for (const tz of ["America/Chicago", "Asia/Kolkata", "UTC"]) expect(branch({ tz }).tz).toBe(tz);
		for (const tz of ["Mars/Base", "+05:00", "", null, 5]) expect(branch({ tz }).tz).toBe("UTC");
	});

	it("keeps five phones, twelve notes and links, a hundred dates, 200 branches", () => {
		const many = <T>(n: number, one: T) => Array.from({ length: n }, () => one);
		const b = branch({
			phones: many(9, { number: "1", label: "" }),
			notes: many(20, { icon: "note", text: "x" }),
			order: many(20, { ch: "wolt", url: "x", label: "" }),
			special: many(150, { date: "2099-01-01" }),
		});
		expect([b.phones.length, b.notes.length, b.order.length, b.special.length]).toEqual([5, 12, 12, 100]);
		expect(sanitize({ branches: many(250, {}) }).branches).toHaveLength(200);
	});
});

describe("small questions", () => {
	const s = fromWordPress(wp.cases.sanitize[0].out);
	it("are answered from the settings", () => {
		expect(mainIndex(s)).toBe(0);
		expect(visible(s).map((b) => b.id)).toEqual(["haifa", "ny"]);
		expect(addressLine(s.branches[1]!)).toBe("210 Bedford Ave, Brooklyn, NY 11211");
		expect(addressLine(branch({ city: "Chicago", postal: "60601" }))).toBe("Chicago");
	});
});

describe("storage", () => {
	it("gives the defaults on a new site, and full settings from old or broken ones", async () => {
		expect(await load(memory())).toEqual({ settings: defaults(), revision: null });
		expect((await load(memory({ rpch: { enabled: true, junk: 1 } }))).settings).toEqual({ ...defaults(), enabled: true });
	});

	it("does not overwrite what someone else saved in the meantime", async () => {
		const store = memory();
		const mine = await load(store);
		const theirs = await save(store, null, { ...defaults(), enabled: true });
		expect(theirs).toEqual({ saved: true, revision: "r1", settings: { ...defaults(), enabled: true } });
		expect(await save(store, mine.revision, defaults())).toEqual({ saved: false });
		expect((await load(store)).settings.enabled).toBe(true);
	});

	it("keeps 200 full branches within EmDash's limit, and refuses more than that whole", async () => {
		const text = (n: number) => "x".repeat(n);
		const real = {
			...blankBranch("a"), name: text(40), street: text(40), city: text(20), message: text(80), tz: "America/Chicago",
			phones: Array.from({ length: 5 }, () => ({ number: "+1 212 555 0142", label: text(15) })), whatsapp: "+1 212 555 0142", email: "hello@example.com",
			hours: Array.from({ length: 7 }, () => [["07:00", "13:00"], ["16:00", "21:00"]]),
			special: Array.from({ length: 12 }, () => ({ date: "2099-01-01", to: "2099-01-02", label: text(15), ranges: [["09:00", "13:00"]] })),
			notes: Array.from({ length: 4 }, () => ({ icon: "note", text: text(40) })), order: Array.from({ length: 4 }, () => ({ ch: "wolt", url: `https://wolt.com/${text(60)}`, label: "" })),
		};
		const chain = sanitize({ branches: Array.from({ length: 200 }, () => real) });
		expect(await save(memory(), null, chain)).toMatchObject({ saved: true });
		const huge: Settings = { ...chain, branches: chain.branches.map((b) => ({ ...b, notes: Array.from({ length: 12 }, () => ({ icon: "note" as const, text: "א".repeat(190) })) })) };
		const store = memory();
		await expect(save(store, null, huge)).rejects.toThrow(TooBig);
		expect(store.values.size).toBe(0);
	});
});

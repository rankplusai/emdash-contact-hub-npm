import { describe, expect, it } from "vitest";
import { answer, checks } from "../src/checks";
import { buildConfig, clockOf, type PublicConfig } from "../src/config";
import { CATALOG } from "../src/generated/catalog.native";
import { setCatalog } from "../src/i18n";
import { blankBranch, defaults, sanitize, type Settings } from "../src/settings";
import { fromWordPress, wp } from "./wordpress";

setCatalog(CATALOG);

/** WordPress's public settings, as EmDash's. */
function expected(out: any, s: Settings): unknown {
	return {
		...out,
		lang: "en",
		logo: out.logo && "https://example.com/logo.png",
		where: { rule: s.open.rule, pages: s.open.pages },
		branches: out.branches.map((b: any) => ({ ...b, form: b.form && "site" })),
	};
}
const one = (branch: object, more: object = {}) => sanitize({ enabled: true, ...more, branches: [{ ...blankBranch("main"), ...branch }] });
const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe("what the visitor's browser gets", () => {
	it.each((wp.cases.config as any[]).map((c, n) => [n, c] as const))("is what WordPress sends, case %s", (_, c) => {
		const s = fromWordPress(c.in);
		s.business.clock = c.h12 ? "12" : "24";
		s.business.weekStart = String(c.weekStart) as "0";
		expect(buildConfig(s, "en")).toEqual(expected(c.out, s));
	});

	it("has the phone and nothing empty for a business with one phone (Review Focus 2)", () => {
		const cfg = buildConfig(one({ phones: [{ number: "(212) 555-0142", label: "" }] }, { business: { name: "One", country: "US" } }), "en");
		const b = cfg.branches[0]!;
		expect(b.main).toEqual([{ id: "phone", icon: "phone", label: "Call", value: "(212) 555-0142", url: "tel:+12125550142", booking: false }]);
		expect([b.address, b.more, b.maps, b.order, b.notes, b.special, b.form, cfg.social]).toEqual(["", [], [], [], [], [], "", []]);
		expect(b.hours.flat()).toEqual([]);
	});

	it("holds nothing of a hidden branch, and no list kept for search engines", () => {
		const s = sanitize({
			enabled: true,
			business: { profiles: ["https://example.org/profile"] },
			branches: [{ id: "a", city: "Chicago" }, { id: "secret", slug: "secret-slug", hidden: true, city: "Nowhere", phones: [{ number: "+12125550199" }] }],
		});
		const text = JSON.stringify(buildConfig(s, "en"));
		for (const hidden of ["secret", "Nowhere", "0199", "example.org", "profiles"]) expect(text).not.toContain(hidden);
	});

	it("speaks the page's language, whatever the owner's", () => {
		const cfg = buildConfig(one({ city: "חיפה", lat: "32.8", lng: "34.9" }), "he");
		expect([cfg.lang, cfg.dir, cfg.t.close, cfg.days[0]]).toEqual(["he", "rtl", "סגירה", "יום ראשון"]);
		expect(buildConfig(one({}), "de").dir).toBe("ltr");
	});

	it("falls back to the site's own name", () => {
		expect(buildConfig(one({}), "en", "My site").name).toBe("My site");
		expect(buildConfig(one({}), "en", "My site").branches[0]!.name).toBe("My site");
		expect(buildConfig(one({}, { business: { name: "Mine" } }), "en", "My site").name).toBe("Mine");
	});
});

describe("the clock and the week", () => {
	const of = (country: string, clock = "auto", weekStart = "auto", lang: "en" | "he" = "en") => {
		const { h12, weekStart: first } = clockOf(sanitize({ business: { country, clock, weekStart } }), lang);
		return [h12, first];
	};
	it("follow the business's country", () => {
		expect([of("US"), of("IL"), of("DE"), of("GB"), of("AU")]).toEqual([[true, 0], [false, 0], [false, 1], [false, 1], [true, 1]]);
	});
	it("follow the language without a country, and the owner before both", () => {
		expect([of("", "auto", "auto", "he"), of("US", "24", "1"), of("IL", "12", "6")]).toEqual([[false, 0], [false, 1], [true, 6]]);
	});
});

describe("the way to a form", () => {
	const contact = { phones: [{ number: "+12125550142", label: "" }] };
	const form = (business: object, branch: object = {}, main = ["phone", "form"]): PublicConfig["branches"][number] =>
		buildConfig(one({ ...contact, ...branch }, { business, main }), "en").branches[0]!;

	it("is the form marked in the layout", () => {
		const b = form({ form: "site" });
		expect([b.form, b.main[1]]).toEqual(["site", { id: "form" }]);
	});
	it("or a link to the owner's page, which needs no place in the panel", () => {
		const link = { id: "formlink", icon: "form", label: "Send a message", value: "Write to us here", url: "/contact/", booking: false };
		const b = form({ form: "link", formUrl: "/contact/" });
		expect([b.form, b.main[1], b.more]).toEqual(["", link, []]);
		expect(form({ form: "link", formUrl: "/contact/" }, {}, ["phone"]).more).toEqual([link]);
	});
	it("can differ by branch", () => {
		expect(ids(form({ form: "link", formUrl: "/contact/" }, { form: "none" }).main)).toEqual(["phone"]);
		expect(form({ form: "site" }, { form: "link", formUrl: "https://example.com/b" }).main[1]).toMatchObject({ url: "https://example.com/b" });
		expect(form({ form: "link", formUrl: "/contact/" }, { form: "site" }).form).toBe("site");
	});
	it("is left out while its address is missing", () => {
		const b = form({ form: "link" });
		expect([b.form, ids(b.main), b.more]).toEqual(["", ["phone"], []]);
	});
});

describe("the owner's screen", () => {
	it("gets a verdict for each field as it was typed, by its place", () => {
		const raw = {
			business: { country: "US", telegram: "@me", messenger: "https://example.com/x", social: { instagram: "a b" }, logo: "//x", formUrl: "/ok" },
			branches: [
				{ phones: [{ number: "" }, { number: "(212) 555-0142" }, { number: "12" }], email: "x", page: "nope", order: [{ ch: "wolt", url: "https://example.com" }, { ch: "nope", url: "x" }] },
				null,
				{ country: "IL", whatsapp: "050-555-0142", sms: "*2345" },
			],
		};
		expect(checks(raw, sanitize(raw))).toEqual({
			"business.telegram": { ok: true, url: "https://t.me/me", show: "t.me/me" },
			"business.messenger": { ok: false, why: "host", host: "m.me" },
			"business.social.instagram": { ok: false, why: "bad" },
			"business.logo": { ok: false, why: "bad" },
			"branches.0.phones.1.number": { ok: true, url: "tel:+12125550142", show: "+12125550142" },
			"branches.0.phones.2.number": { ok: false, why: "bad" },
			"branches.0.email": { ok: false, why: "bad" },
			"branches.0.page": { ok: false, why: "bad" },
			"branches.0.order.0.url": { ok: false, why: "host", host: "wolt.com" },
			"branches.2.whatsapp": { ok: true, url: "https://wa.me/972505550142", show: "+972505550142" },
			"branches.2.sms": { ok: false, why: "star" },
		});
	});

	it("gets the preview, the map links and how the colour reads", () => {
		const a = answer({ design: { color: "#ffd84d" }, branches: [{ city: "Chicago" }] }, "en", "My site");
		expect(a.config.name).toBe("My site");
		expect(a.css).toMatch(/^\.rpch\{--c:#/);
		expect(Object.keys(a.maps[0]!)).toEqual(["waze", "googlemaps", "applemaps"]);
		expect(a.maps[0]!.googlemaps).toContain("Chicago");
		expect(a.color).toEqual({ white: false, darker: true });
		expect(answer(null, "en").config.branches).toHaveLength(1);
		expect(answer(defaults(), "en").color).toEqual({ white: true, darker: false });
	});
});

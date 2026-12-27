/// <reference types="node" />

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { findTexts } from "../scripts/texts.ts";
import { CATALOG as NATIVE } from "../src/generated/catalog.native";
import { CATALOG as REGISTRY } from "../src/generated/catalog.registry";
import { CHANNELS, TEXTS, TYPES } from "../src/generated/data";
import { dayNames, isRtl, keyOf, LANGS, pickLang, setCatalog, tr, visitorTexts } from "../src/i18n";

const slots = (text: string) => [...text.matchAll(/%(?:\d\$)?s/g)].map(([slot]) => slot).sort();
const letters: Record<string, RegExp> = { he: /[א-ת]/, ar: /[\u0621-\u064a]/, ru: /[а-яА-Я]/, de: /[a-z]/ };

describe("the languages", () => {
	it("are picked from a page's tag, English when it is none of ours", () => {
		expect(["he-IL", "HE", "ar_EG", "ru", "de-AT", "fr", "", null, undefined, "iw"].map(pickLang)).toEqual([
			"he", "he", "ar", "ru", "de", "en", "en", "en", "en", "en",
		]);
	});
	it("know their direction and their days, Sunday first", () => {
		expect(LANGS.filter(isRtl)).toEqual(["he", "ar"]);
		expect(dayNames("en")).toEqual(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
		expect(dayNames("de")[1]).toBe("Montag");
		expect(dayNames("he")[0]).toMatch(/ראשון/);
	});
});

describe.each([
	["native", NATIVE],
	["registry", REGISTRY],
])("the %s package's texts", (name, catalog) => {
	it("have every visitor text in every language", () => {
		setCatalog(catalog);
		const english = visitorTexts("en");
		expect(Object.keys(english)).toEqual(Object.keys(TEXTS));
		expect(english.orderTab).toBe("Order");
		for (const lang of LANGS.slice(1)) {
			const texts = visitorTexts(lang);
			for (const [id, text] of Object.entries(texts)) {
				expect(text, `${lang} ${id}`).toBeTruthy();
				expect(slots(text), `${lang} ${id}`).toEqual(slots(english[id]!));
			}
			expect(texts.close).toMatch(letters[lang]!);
			expect(texts.close).not.toBe(english.close);
		}
	});

	it("tell texts with the same English apart by their context", () => {
		setCatalog(catalog);
		expect(tr("he", "tab\u0004Message")).toBe("הודעה");
		expect(tr("en", "tab\u0004Message")).toBe("Message");
		expect(tr("he", CHANNELS.tenbis!.name)).toBe("תן ביס");
	});

	it("fill in what is said about something", () => {
		setCatalog(catalog);
		expect(tr("en", "Works. Opens %s", "x")).toBe("Works. Opens x");
		expect(tr("en", "opens %1$s at %2$s", "Monday", "09:00")).toBe("opens Monday at 09:00");
		// What is filled in is never read for slots again.
		expect(tr("en", "opens %1$s at %2$s", "%2$s", "$&")).toBe("opens %2$s at $&");
	});

	it(`carry the settings screen in ${name === "native" ? "five languages" : "English and Hebrew"}`, () => {
		setCatalog(catalog);
		const shop = TYPES.ShoeStore!;
		expect(tr("he", shop)).toMatch(letters.he!);
		if (name === "native") expect(tr("ru", shop)).toMatch(letters.ru!);
		else expect(tr("ru", shop)).toBe("Shoe store");
	});
});

describe("the texts a screen asks for", () => {
	it("are found, whatever they hold", () => {
		expect(findTexts('T("One") + T( "Say \\"two\\"" ) + tr(lang, "Three") + tr(x.lang, D)', "a.ts")).toEqual(["One", 'Say "two"', "Three"]);
	});
	it("must be written out, or a translation could be missing in silence", () => {
		expect(() => findTexts('T(ok ? "One" : "Two")', "a.ts")).toThrow(/a\.ts/);
		expect(() => findTexts("T(`One`)", "a.ts")).toThrow(/a\.ts/);
	});
	it("are the only ones carried", () => {
		const wp = JSON.parse(readFileSync(resolve(import.meta.dirname, "../wp-render.json"), "utf8"));
		// The directory package has no use for WordPress's own words.
		expect(wp.adminTexts).toContain("No form plugin found");
		for (const catalog of [NATIVE, REGISTRY]) expect(catalog.keys).not.toContain(keyOf("No form plugin found"));
	});
});

/// <reference types="node" />

// core/wp-render.json is generated from the WordPress plugin (`npm run wp`).
// This fails when the plugin changed and the file was not generated again.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { WORDPRESS_FILES } from "../scripts/wordpress-files";

const CLASSES = ["block", "channels", "colors", "config", "countries", "data", "forms", "frontend", "hours", "icons", "schema", "strings"];
const LOCALES = ["he_IL", "ar", "ru_RU", "de_DE"];
const SOURCES = [
	...CLASSES.map((name) => `includes/class-rpch-${name}.php`),
	"assets/js/core.js",
	"assets/js/hub.js",
	"assets/css/hub.css",
	...LOCALES.map((locale) => `languages/contactplus-hub-by-rankplus-${locale}.po`),
];

const wp = JSON.parse(readFileSync(resolve(import.meta.dirname, "../wp-render.json"), "utf8"));

describe("wp-render.json", () => {
	it.each(SOURCES)("was made from this %s (else run `npm run wp`)", (file) => {
		const hash = createHash("sha256").update(readFileSync(resolve(WORDPRESS_FILES, file))).digest("hex");
		expect(wp.sources[file]).toBe(hash);
	});

	it("names no other file", () => {
		expect(Object.keys(wp.sources).sort()).toEqual([...SOURCES].sort());
	});

	it("has what the generators need", () => {
		expect(Object.keys(wp.channels)).toHaveLength(24);
		expect(Object.keys(wp.countries.phone).length).toBeGreaterThan(200);
		expect(wp.types.LocalBusiness).toBe("Local business");
		expect(wp.icons).toContain('id="rpch-i-chat"');
		expect(wp.texts.orderTab).toBe("tab\u0004Order");
		expect(wp.texts.close).toBe("Close");
	});

	it("has cases for every rule that is written again in TypeScript", () => {
		for (const [name, least] of Object.entries({ resolve: 60, phone: 25, map: 6, time: 12, ranges: 8, colors: 10, slug: 6, sanitize: 8, config: 5, schema: 6 }))
			expect(wp.cases[name].length, name).toBeGreaterThanOrEqual(least);
		const reasons = new Set(wp.cases.resolve.map((c: { out: { why?: string } }) => c.out.why));
		for (const why of [undefined, "empty", "star", "bad", "host", "home"]) expect(reasons).toContain(why);
	});
});

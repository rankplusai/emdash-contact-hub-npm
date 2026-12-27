/// <reference types="node" />

// Every case was answered by the WordPress plugin's own PHP (core/scripts/render-wp.php).

import { readFileSync } from "node:fs";
import { resolve as path } from "node:path";
import { describe, expect, it } from "vitest";
import { idsOf, mapUrl, phone, resolve } from "../src/channels";
import { colorCss, contrast, onColor } from "../src/colors";
import { CATALOG } from "../src/generated/catalog.native";
import { CHANNELS } from "../src/generated/data";
import { hoursSchema, hoursText, ranges, time, upcoming } from "../src/hours";
import { setCatalog } from "../src/i18n";
import { slug, text, typed } from "../src/text";

setCatalog(CATALOG);
const { cases, channels } = JSON.parse(readFileSync(path(import.meta.dirname, "../wp-render.json"), "utf8"));
type Case = { in: any[]; out: any };
const answers = (list: Case[], fn: (...args: any[]) => unknown) =>
	it.each(list.map((c) => [JSON.stringify(c.in), c] as const))("%s", (_, c) => {
		// PHP has no empty object: [] stands for "no context".
		expect(fn(...c.in.map((arg, n) => (n === 2 && Array.isArray(arg) ? {} : arg)))).toEqual(c.out);
	});

it("has the channels as WordPress has them, field for field", () => {
	expect(JSON.stringify(CHANNELS)).toBe(JSON.stringify(channels));
});

describe("a typed link or number", () => answers(cases.resolve, resolve));
describe("a phone number", () => answers(cases.phone, phone));
describe("a map link", () => answers(cases.map, mapUrl));
describe("a time", () => answers(cases.time, time));
describe("opening hours", () => answers(cases.ranges, ranges));
describe("a name in links", () => answers(cases.slug, slug));
describe("a colour", () =>
	answers(cases.colors, (hex: string) => ({ css: colorCss(hex), on: onColor(hex), contrast: Number(contrast(hex, "#ffffff").toFixed(6)) })));

describe("links", () => {
	it("are listed in WordPress's order", () => {
		expect(idsOf("contact")).toEqual(["phone", "whatsapp", "email", "sms", "telegram", "messenger"]);
		expect(idsOf("navigate")).toEqual(["waze", "googlemaps", "applemaps"]);
	});
	it.each([null, undefined, {}, [], true, Symbol("x"), "__proto__", "constructor"])("take nothing strange: %s", (value) => {
		expect(resolve("phone", value)).toMatchObject({ ok: false });
		expect(resolve(value as string, "x")).toEqual({ ok: false, why: "bad" });
		expect(phone("0501234567", value as string)).toMatchObject({ ok: false });
	});
	it("survive half a character in a message", () => {
		expect(resolve("whatsapp", "050-555-0142", { country: "IL", message: "a\ud83d" })).toMatchObject({ ok: true });
	});
});

describe("what an owner types", () => {
	it("is kept as text, without tags", () => {
		expect(text(" <b>Café</b>\n<script>x()</script> 5 < 6 & 20%de ", 190)).toBe("Café 5 < 6 & 20%de");
		expect(text("אבגד", 2)).toBe("אב");
		expect(text("👩‍🍳👩‍🍳", 1)).toBe("👩");
		expect(text(12, 9)).toBe("12");
		for (const v of [null, undefined, {}, [], ["x"]]) expect(text(v, 9)).toBe("");
	});
	it("keeps the codes of an address", () => {
		expect(typed(" https://example.com/%D7%90\u0007 ")).toBe("https://example.com/%D7%90");
		expect(typed("x".repeat(600))).toHaveLength(500);
	});
});

describe("special dates", () => {
	const at = new Date("2026-06-15T23:30:00Z");
	const day = (date: string, to = "") => ({ date, to, label: "", ranges: [] as [string, string][] });
	it("are dropped once over, by the branch's own clock", () => {
		const list = [day("2026-06-16"), day("2026-06-15"), day("2026-06-14"), day("2026-06-01", "2026-06-20")];
		const dates = (tz: string, from: "now" | "yesterday") => upcoming(list, tz, from, at).map((s) => s.date);
		expect(dates("UTC", "now")).toEqual(["2026-06-01", "2026-06-15", "2026-06-16"]);
		expect(dates("Asia/Jerusalem", "now")).toEqual(["2026-06-01", "2026-06-16"]);
		expect(dates("Asia/Jerusalem", "yesterday")).toEqual(["2026-06-01", "2026-06-15", "2026-06-16"]);
	});
	it("tell search engines that a day is closed", () => {
		expect(hoursSchema([[], [], [], [], [], [], []], [day("2099-01-01")], "UTC")).toEqual([
			{ "@type": "OpeningHoursSpecification", opens: "00:00", closes: "00:00", validFrom: "2099-01-01", validThrough: "2099-01-01" },
		]);
	});
	it("are written the way the site writes times", () => {
		expect(hoursText([["07:00", "13:00"], ["16:00", "24:00"]], false, "en")).toBe("07:00–13:00, 16:00–00:00");
		expect(hoursText([["00:30", "13:00"]], true, "en")).toBe("12:30 AM–1:00 PM");
		expect(hoursText([["00:00", "24:00"]], true, "en")).toBe("Open 24 hours");
		expect(hoursText([], true, "he")).toBe("סגור");
	});
});

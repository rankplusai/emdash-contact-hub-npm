/// <reference types="node" />

// What the owner's screens add to the rules: hours typed as text, time zones.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { switchOff, switchOn, changeDraft, loadDraft } from "../src/draft";
import type { Host } from "../src/handlers";
import { typedHours, writtenHours } from "../src/hours";
import { load, sanitize } from "../src/settings";
import { fitZones, zonesOf } from "../src/zones";
import { memory } from "./memory";
import { shop } from "./page";

describe("hours typed as text", () => {
	it.each([
		["9-17", [["09:00", "17:00"]]],
		["09:00–13:00, 1600-21:30", [["09:00", "13:00"], ["16:00", "21:30"]]],
		["18:00 - 2:00", [["18:00", "02:00"]]],
		["0-24", [["00:00", "24:00"]]],
		["", []],
		["  ", []],
	])("%j", (typed, ranges) => {
		expect(typedHours(typed)).toEqual(ranges);
		expect(typedHours(writtenHours(ranges as never))).toEqual(ranges);
	});
	it.each(["9", "9-", "nine-five", "9-17-20", "9-25", "9-17, x", "1-2,2-3,3-4,4-5,5-6,6-7,7-8"])("refuses %j whole", (typed) => expect(typedHours(typed)).toBeNull());
});

describe("time zones", () => {
	it("are the ones WordPress knows, where a country has one", () => {
		const wp = JSON.parse(readFileSync(resolve(import.meta.dirname, "../wp-render.json"), "utf8")) as { zoneOf: Record<string, string> };
		const offset = (timeZone: string, month: number) => new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" }).format(Date.UTC(2026, month, 15));
		for (const [country, zone] of Object.entries(wp.zoneOf)) {
			const [own, ...more] = zonesOf(country);
			expect([country, more]).toEqual([country, []]);
			for (const month of [0, 6]) expect([country, offset(own!, month)]).toEqual([country, offset(zone, month)]);
		}
	});
	const at = (country: string, tz = "UTC", own = "") => sanitize({ business: { country }, branches: [{ id: "a", tz, country: own }] });
	const zone = (before: ReturnType<typeof at>, after: ReturnType<typeof at>) => fitZones(before, after).branches[0]!.tz;

	it("offers the country's own", () => {
		expect(zonesOf("US")).toContain("Pacific/Honolulu");
		expect(zonesOf("US")).not.toContain("Europe/Paris");
		expect(zonesOf("IL")).toEqual(["Asia/Jerusalem"]);
		expect(zonesOf("DE")[0]).toBe("Europe/Berlin");
		// No country, no hint: every zone, so "Open now" can always be set right. "UTC" stands for none chosen.
		expect(zonesOf("")).toEqual(expect.arrayContaining(["America/Chicago", "Asia/Jerusalem", "Europe/London"]));
		expect(zonesOf("")).not.toContain("UTC");
	});
	it("follows the country until the owner chose one, and again when the country changes", () => {
		expect(zone(at(""), at("IL"))).toBe("Asia/Jerusalem");
		expect(zone(at("US", "America/Chicago"), at("US", "America/Denver"))).toBe("America/Denver");
		expect(zone(at("US", "America/Chicago"), at("DE", "America/Chicago"))).toBe("Europe/Berlin");
		expect(zone(at("US", "America/Chicago"), at("US", "America/Chicago", "FR"))).toBe("Europe/Paris");
		expect(zone(at("US", "Europe/Paris", "FR"), at("IL", "Europe/Paris", "FR"))).toBe("Europe/Paris");
		expect(zone(at(""), at(""))).toBe("UTC");
		expect(zone(at(""), at("", "Europe/London"))).toBe("Europe/London");
	});
	it("guesses none where only the owner can tell", () => {
		expect(zone(at(""), at("US"))).toBe("UTC");
		expect(zone(at("IL", "Asia/Jerusalem"), at("US", "Asia/Jerusalem"))).toBe("UTC");
		expect(zone(at("IL", "Asia/Jerusalem"), at("US", "America/Chicago"))).toBe("America/Chicago");
	});
});

describe("on and off", () => {
	const host = (live: object): Host => ({ settings: memory({ rpch: live }), kv: memory(), siteName: "" });
	it("on publishes the draft too", async () => {
		const h = host(shop({ enabled: false }));
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		await switchOn(h);
		expect((await load(h.settings)).settings).toMatchObject({ enabled: true, credit: true });
		expect((await loadDraft(h)).pending).toBe(false);
	});
	it("off changes nothing else, and leaves the draft unpublished", async () => {
		const h = host(shop());
		await changeDraft(h, (s) => ({ ...s, credit: true }));
		await switchOff(h);
		expect((await load(h.settings)).settings).toMatchObject({ enabled: false, credit: false });
		expect(await loadDraft(h)).toMatchObject({ pending: true, settings: { enabled: false, credit: true } });
	});
});

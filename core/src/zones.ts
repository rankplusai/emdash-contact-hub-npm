// A branch's clock follows its country until the owner picks another.

import type { Settings } from "./settings";

/** Countries with more than one zone, where nearly everyone lives in this one, and places that engines list none for. */
const MOSTLY: Readonly<Record<string, string>> = {
	AC: "Atlantic/St_Helena", AR: "America/Argentina/Buenos_Aires", CL: "America/Santiago", CN: "Asia/Shanghai", CY: "Asia/Nicosia",
	DE: "Europe/Berlin", EC: "America/Guayaquil", ES: "Europe/Madrid", MY: "Asia/Kuala_Lumpur", NZ: "Pacific/Auckland",
	PT: "Europe/Lisbon", TA: "Atlantic/St_Helena", UA: "Europe/Kiev", UZ: "Asia/Tashkent", XK: "Europe/Belgrade",
};

/** The zones to choose from, the usual one first; one leaves nothing to choose. Every zone while there is no country. */
export function zonesOf(country: string): string[] {
	if (!country) return Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC");
	// Newer than the type library.
	const locale = new Intl.Locale(`und-${country}`) as Intl.Locale & { getTimeZones?(): string[]; timeZones?: string[] };
	const all = locale.getTimeZones?.() ?? locale.timeZones ?? [];
	const usual = MOSTLY[country];
	return usual ? [usual, ...all.filter((zone) => zone !== usual)] : all;
}

/** Where a branch in this country is unless the owner says otherwise; "" when only they can tell. */
function usualZone(country: string): string {
	const all = zonesOf(country);
	return MOSTLY[country] ?? (all.length === 1 ? all[0]! : "");
}

/** Gives each branch its country's usual zone where the country is new, or where none was chosen yet. "UTC" is none. */
export function fitZones(before: Settings, after: Settings): Settings {
	const country = (s: Settings, id: string): string => s.branches.find((b) => b.id === id)?.country || s.business.country;
	return {
		...after,
		branches: after.branches.map((b) => {
			const now = country(after, b.id);
			const moved = now !== country(before, b.id);
			if ((!moved && b.tz !== "UTC") || zonesOf(now).includes(b.tz)) return b;
			return { ...b, tz: usualZone(now) || (moved ? "UTC" : b.tz) };
		}),
	};
}

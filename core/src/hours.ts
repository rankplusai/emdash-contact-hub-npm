// Opening hours on the server: cleaning, plain text and schema.org. Whether a
// branch is open right now is worked out in the browser (the WordPress plugin's
// core.js), because answers and pages are cached.

import { type Lang, tr } from "./i18n";

export type Range = [string, string];
export interface Special {
	date: string;
	to: string;
	label: string;
	ranges: Range[];
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "7", "730", "7:30" or "07:30" as HH:MM; "" when it is no time. 24:00 ends a day. */
export function time(v: unknown): string {
	const m = typeof v === "string" || typeof v === "number" ? /^\s*(\d{1,2})[:.\s]?(\d{2})?\s*$/.exec(String(v)) : null;
	if (!m) return "";
	const h = Number(m[1]);
	const n = Number(m[2] ?? 0);
	return h > 24 || n > 59 || (h === 24 && n > 0) ? "" : `${String(h).padStart(2, "0")}:${String(n).padStart(2, "0")}`;
}

/** Up to six pairs, in order. */
export function ranges(v: unknown): Range[] {
	const out: Range[] = [];
	for (const pair of Array.isArray(v) ? v : []) {
		if (!Array.isArray(pair)) continue;
		let from = time(pair[0]);
		let to = time(pair[1]);
		if (from === "" || to === "") continue;
		if (from === "24:00") from = "00:00";
		// Same time twice is a whole day.
		if (from === to) [from, to] = ["00:00", "24:00"];
		out.push([from, to === "00:00" ? "24:00" : to]);
		if (out.length === 6) break;
	}
	return out.sort((a, b) => (a.join() < b.join() ? -1 : 1));
}

/** Hours typed in one field, "9-13, 16-20"; null when any of it cannot be read. */
export function typedHours(text: string): Range[] | null {
	const parts = text.split(",").filter((part) => part.trim());
	const pairs = parts.map((part) => part.split(/[-–—]/));
	const read = ranges(pairs);
	return read.length === parts.length && pairs.every((pair) => pair.length === 2) ? read : null;
}

/** The same hours for that field. */
export const writtenHours = (list: readonly Range[]): string => list.map((range) => range.join("-")).join(", ");

export const anyHours = (hours: readonly Range[][]): boolean => hours.some((day) => day.length > 0);

/** A clock time the way the site writes times. */
function clock(hhmm: string, h12: boolean): string {
	const v = hhmm === "24:00" ? "00:00" : hhmm;
	if (!h12) return v;
	const h = Number(v.slice(0, 2));
	return `${h % 12 || 12}:${v.slice(3)} ${h < 12 ? "AM" : "PM"}`;
}

/** "07:00–13:00, 16:00–21:00", "Open 24 hours" or "Closed". */
export function hoursText(list: readonly Range[], h12: boolean, lang: Lang): string {
	if (!list.length) return tr(lang, "Closed");
	return list
		.map(([from, to]) => (from === "00:00" && to === "24:00" ? tr(lang, "Open 24 hours") : `${clock(from, h12)}–${clock(to, h12)}`))
		.join(", ");
}

/** The date in a time zone, as YYYY-MM-DD. */
function dateIn(tz: string, at: Date): string {
	const options = { year: "numeric", month: "2-digit", day: "2-digit" } as const;
	try {
		return new Intl.DateTimeFormat("en-CA", { ...options, timeZone: tz }).format(at);
	} catch {
		return at.toISOString().slice(0, 10);
	}
}

/** Special dates that are not over yet, soonest first. "yesterday" also keeps those that ended then. */
export function upcoming(special: readonly Special[], tz: string, from: "now" | "yesterday" = "now", now = new Date()): Special[] {
	const day = dateIn(tz, now);
	const since = from === "now" ? day : new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
	return special.filter((s) => (s.to || s.date) >= since).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * openingHoursSpecification: equal days share an entry, a range past midnight
 * is one entry, 24 hours is 00:00 to 23:59, a closed special date opens and
 * closes at 00:00 (Google's documented forms).
 */
export function hoursSchema(hours: readonly Range[][], special: readonly Special[], tz: string): object[] {
	const type = { "@type": "OpeningHoursSpecification" };
	const end = (to: string) => (to === "24:00" ? "23:59" : to);
	const days = new Map<string, string[]>();
	hours.forEach((list, dow) => {
		for (const range of list) days.set(range.join("-"), [...(days.get(range.join("-")) ?? []), DAYS[dow]!]);
	});
	const usual = [...days].map(([key, dayOfWeek]) => {
		const [opens = "", closes = ""] = key.split("-");
		return { ...type, dayOfWeek, opens, closes: end(closes) };
	});
	const closed: Range[] = [["00:00", "00:00"]];
	return [
		...usual,
		...upcoming(special, tz).flatMap((s) =>
			(s.ranges.length ? s.ranges : closed).map(([opens, closes]) => ({ ...type, opens, closes: end(closes), validFrom: s.date, validThrough: s.to || s.date })),
		),
	];
}

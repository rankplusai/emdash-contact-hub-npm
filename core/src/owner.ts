// What both settings screens say to the owner in the same words.

import { channel, type Resolved } from "./channels";
import { PHONE } from "./generated/data";
import { type Lang, tr } from "./i18n";
import { blankBranch, MAX_BRANCHES, type Settings } from "./settings";

/** A Latin name or number keeps its own direction inside a right-to-left sentence. */
export const ltr = (v: string): string => `\u2066${v}\u2069`;

/** [value, label] */
type Options = readonly (readonly [string, string])[];

/** Every country, by its name in this language. */
export function countries(lang: Lang, none: string): Options {
	const names = new Intl.DisplayNames([lang, "en"], { type: "region" });
	const list = Object.keys(PHONE).map((id) => [id, names.of(id) ?? id] as const);
	const { compare } = new Intl.Collator(lang);
	return [["", none], ...list.sort((a, b) => compare(a[1], b[1]))];
}

export const channelName = (lang: Lang, id: string): string => tr(lang, channel(id)!.name);
export const example = (lang: Lang, id: string): string => tr(lang, channel(id)?.example ?? "");

/** The verdict on what was typed for a channel, or on an address. */
export function verdict(lang: Lang, id: string, r: Resolved): string {
	const phone = channel(id)?.kind === "phone";
	if (r.ok) return phone ? tr(lang, "Works. Will dial %s", ltr(r.show)) : tr(lang, "Works. Opens %s", ltr(r.show));
	if (r.why === "star") return tr(lang, "Short numbers work for calls only. Enter the full number.");
	if (r.why === "host") return tr(lang, "This link is not from %1$s. It should start with %2$s.", channelName(lang, id), ltr(r.host ?? ""));
	if (r.why === "home") return tr(lang, "This is the %s home page. Paste the link to your own page.", channelName(lang, id));
	const sample = ltr(example(lang, id) || "https://example.com/contact");
	return phone ? tr(lang, "This number looks too short or too long. Example: %s", sample) : tr(lang, "This does not look right. Example: %s", sample);
}

/** Changes places, when both are there. */
export const swap = (list: unknown[], a: number, b: number): void => {
	if (a >= 0 && b >= 0 && a < list.length && b < list.length) [list[a], list[b]] = [list[b], list[a]];
};

/** A new branch, alone or as a copy, with ids of its own; its id, or "" when there is no room. */
export function addBranch(s: Settings, name: string, from?: number): string {
	if (s.branches.length >= MAX_BRANCHES) return "";
	const source = from === undefined ? undefined : s.branches[from];
	const base = source ? source.id.replace(/-\d+$/, "") : "branch";
	let n = 2;
	while (s.branches.some((b) => b.id === `${base}-${n}` || b.slug === `${base}-${n}`)) n++;
	const id = `${base}-${n}`;
	const { type, country, tz } = s.branches[0]!;
	s.branches.splice(from === undefined ? s.branches.length : from + 1, 0, { ...(source ? structuredClone(source) : { ...blankBranch(id), type, country, tz }), id, slug: id, page: "", name });
	return id;
}

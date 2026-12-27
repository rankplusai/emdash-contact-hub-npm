import { TEXTS } from "./generated/data";
import { keyOf } from "./key";

export { keyOf };
export const LANGS = ["en", "he", "ar", "ru", "de"] as const;
export type Lang = (typeof LANGS)[number];

/** The translations one package carries; written by core/scripts/build-strings.mjs. */
export type Catalog = {
	/** keyOf() of each English text, with a space between them. */
	readonly keys: string;
} & {
	/** Aligned with `keys`; "" or past the end: the text stays in English. */
	readonly [lang in Exclude<Lang, "en">]: readonly string[];
};

let current: { catalog: Catalog; index: Map<string, number> } | undefined;

/** Each package's entry calls this once, when it loads. */
export function setCatalog(catalog: Catalog): void {
	current = { catalog, index: new Map(catalog.keys.split(" ").map((key, n) => [key, n])) };
}

/** The language of a tag such as "he-IL"; English when it is not one of ours. */
export function pickLang(tag: string | null | undefined): Lang {
	const first = (tag ?? "").split(/[-_]/, 1)[0]?.trim().toLowerCase();
	return LANGS.find((lang) => lang === first) ?? "en";
}

export function isRtl(lang: Lang): boolean {
	return lang === "he" || lang === "ar";
}

/** Puts values in place of %s, or of %1$s and %2$s. */
export function fill(text: string, args: readonly string[]): string {
	let next = 0;
	return text.replace(/%(?:(\d)\$)?s/g, (_, n?: string) => args[n ? Number(n) - 1 : next++] ?? "");
}

/** A text by its English original ("context EOT text" where WordPress gives a context). */
export function tr(lang: Lang, english: string, ...args: string[]): string {
	if (!current) throw new Error("Contact Hub: setCatalog() must run before any text is read");
	const translated = lang === "en" ? "" : current.catalog[lang][current.index.get(keyOf(english)) ?? -1];
	const text = translated || english.slice(english.indexOf("\u0004") + 1);
	return args.length ? fill(text, args) : text;
}

/** The panel's own texts, by the names hub.js knows them by. */
export function visitorTexts(lang: Lang): Record<string, string> {
	return Object.fromEntries(Object.entries(TEXTS).map(([id, english]) => [id, tr(lang, english)]));
}

/** Sunday first. 4 January 2026 was a Sunday. */
export function dayNames(lang: Lang): string[] {
	const format = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
	return Array.from({ length: 7 }, (_, day) => format.format(new Date(Date.UTC(2026, 0, 4 + day))));
}

// What an owner typed, made plain text. The WordPress plugin does the same with
// WordPress's own functions; two of their habits are left out, because these
// texts are only ever shown as text: a lone "<" stays, and so does "%41".

/** What PHP's trim() takes off. */
export const trim = (v: string): string => v.replace(/^[ \t\n\r\0\v]+|[ \t\n\r\0\v]+$/g, "");

const isPlain = (v: unknown): v is string | number | boolean => ["string", "number", "boolean"].includes(typeof v);

/** Cut to a number of characters, never through one. */
const cut = (v: string, max: number): string => Array.from(v).slice(0, max).join("");

const withoutTags = (v: string, open: RegExp): string =>
	v.toWellFormed().replace(/<(script|style)[^>]*?>[\s\S]*?<\/\1>/gi, "").replace(open, "");

/** One line of text. */
export function text(v: unknown, max = 190): string {
	if (!isPlain(v)) return "";
	return trim(cut(trim(withoutTags(String(v), /<(?!\s)[^>]*>/g).replace(/[\r\n\t ]+/g, " ")), max));
}

/** A link or a number. Percent codes stay: they are part of addresses. */
export function typed(v: unknown): string {
	if (!isPlain(v)) return "";
	const line = trim(withoutTags(String(v), /<(?!\s)[^>]*(?:>|$)/g).replace(/[\r\n\t ]+/g, " "));
	return trim(cut(line.replace(/[\x00-\x1f\x7f]/g, ""), 500));
}

/** Lower-case letters and digits of any script, joined by hyphens. */
export function slug(v: unknown): string {
	if (!isPlain(v)) return "";
	const joined = String(v).toWellFormed().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
	return cut(joined, 60).replace(/^-+|-+$/g, "");
}

// The screen's language: the admin's own, which EmDash writes on <html>.

import { ltr } from "../../../core/src/owner.ts";
import { isRtl, type Lang, pickLang, tr } from "../../../core/src/i18n.ts";

export let lang: Lang = "en";
export const readLang = (): void => void (lang = pickLang(document.documentElement.lang));
export const rtl = (): boolean => isRtl(lang);

/** Latin names keep their own direction inside a right-to-left sentence. */
export const plain = (text: string): string => (rtl() ? text.replace(/Powered by Rank\+|Rank\+|#contact-hub[^\s,.]*/g, ltr) : text);

/** A text by its English original. */
export function T(english: string, ...args: string[]): string {
	return plain(tr(lang, english, ...args));
}

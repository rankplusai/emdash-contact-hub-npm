// A page of its own for every test: a happy-dom window in which the real
// bundle runs, with EmDash's answers behind it.

import { Window } from "happy-dom";
import { afterEach } from "vitest";
import { colorCss } from "../src/colors";
import { buildConfig, type PublicConfig } from "../src/config";
import { CATALOG } from "../src/generated/catalog.native";
import { type Lang, setCatalog } from "../src/i18n";
import { sanitize, type Settings } from "../src/settings";

setCatalog(CATALOG);

export const settle = async (ms = 0) => {
	for (let i = 0; i < 5; i++) await new Promise((done) => setTimeout(done, ms / 5));
};

/** A business with two branches, one of them open around the clock. */
export const shop = (change: object = {}): Settings =>
	sanitize({
		enabled: true,
		credit: false,
		business: { name: "Tamar", country: "US", form: "site" },
		branches: [
			{ id: "loop", slug: "loop", name: "Loop", city: "Chicago", phones: [{ number: "(312) 555-0142" }], hours: Array.from({ length: 7 }, () => [["00:00", "24:00"]]) },
			{ id: "north", slug: "north", name: "North", city: "Chicago" },
		],
		...change,
	});
export type Cfg = PublicConfig & { css: string };
export const cfgOf = (s: Settings, lang: Lang = "en"): Cfg => ({ ...buildConfig(s, lang), css: colorCss(s.design.color) });

const pages: Window[] = [];
afterEach(async () => {
	for (const page of pages.splice(0)) await page.happyDOM.close();
});

export interface Page {
	win: any;
	doc: Document;
	$: <T extends HTMLElement = HTMLElement>(q: string) => T | null;
	$$: (q: string) => HTMLElement[];
	/** Errors nothing on the page caught. */
	errors: unknown[];
	run(script: string): void;
	/** Astro's client-side navigation: a new body, head and address. */
	swap(path: string, body?: string, lang?: string): void;
}

export function open(url = "https://example.com/", body = "<main>Page</main>", lang = "en"): Page {
	const win = new Window({ url, width: 1200, height: 800, settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true } as object });
	pages.push(win);
	const doc = win.document as unknown as Document;
	doc.documentElement.lang = lang;
	doc.head.innerHTML = '<style id="rpch-style">.x{}</style>';
	doc.body.innerHTML = body;
	const errors: unknown[] = [];
	win.addEventListener("error", (event) => errors.push(event));
	win.scrollTo = () => {};
	return {
		win,
		doc,
		$: (q) => doc.querySelector(q),
		$$: (q) => [...doc.querySelectorAll<HTMLElement>(q)],
		errors,
		run: (script) => void win.eval(script),
		swap(path, next = "<main>Next</main>", to = doc.documentElement.lang) {
			doc.dispatchEvent(new win.Event("astro:before-swap") as unknown as Event);
			win.history.pushState({ index: 1 }, "", path);
			doc.documentElement.removeAttribute("class");
			doc.documentElement.lang = to;
			doc.head.innerHTML = "";
			const fresh = doc.createElement("body");
			fresh.innerHTML = next;
			doc.body.replaceWith(fresh);
			doc.dispatchEvent(new win.Event("astro:after-swap") as unknown as Event);
		},
	};
}

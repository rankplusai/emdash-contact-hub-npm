/// <reference types="node" />

// The WordPress plugin's own answers, and what EmDash's settings look like
// where the two differ on purpose.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Settings } from "../src/settings";

export const wp = JSON.parse(readFileSync(resolve(import.meta.dirname, "../wp-render.json"), "utf8"));

/** Its form plugins stand for "the form in the layout". */
const form = (v: string) => (v === "" || v === "none" ? v : "site");
const page = (id: number) => (id ? `/branch-${id}/` : "");

/** WordPress's stored settings as EmDash's. */
export function fromWordPress(s: any): Settings {
	const { shortcode: _, social, logo, ...business } = s.business;
	const { block: __, ...open } = s.open;
	const { setupDone, ...rest } = s;
	return {
		...rest,
		enabled: setupDone,
		business: {
			...business,
			logo: logo ? "https://example.com/logo.png" : "",
			social: Array.isArray(social) ? {} : social,
			form: form(business.form),
			formUrl: "",
			clock: "auto",
			weekStart: "auto",
		},
		open: { ...open, pages: [] },
		branches: s.branches.map(({ shortcode: ___, ...b }: any) => ({ ...b, form: form(b.form), formUrl: "", page: page(b.page) })),
	};
}

/** The same settings as an owner's screen would send them. */
export function typedInWordPress(input: any): unknown {
	if (typeof input !== "object" || input === null || Array.isArray(input)) return input;
	const out = structuredClone(input);
	if ("setupDone" in out) out.enabled = out.setupDone;
	if (out.business && typeof out.business === "object") {
		if (out.business.logo) out.business.logo = "https://example.com/logo.png";
		if (out.business.form) out.business.form = form(out.business.form);
	}
	for (const b of Array.isArray(out.branches) ? out.branches : [])
		if (b && typeof b === "object") {
			if (b.form) b.form = form(b.form);
			if (b.page) b.page = page(b.page);
		}
	return out;
}

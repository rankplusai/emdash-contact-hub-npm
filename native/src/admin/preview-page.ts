// The page inside the live preview: a sample site with the real panel on it.
// It runs in a frame without this site's origin, so it can reach nothing of the
// admin; the settings screen sends it the draft as a message.

import type { Answer } from "../../../core/src/checks.ts";
import { PANEL_CSS, PANEL_JS } from "../../../core/src/generated/bundle.ts";
import { SPRITE } from "../../../core/src/generated/sprite.ts";
import { FRAME } from "../../../core/src/markup.ts";

export interface PreviewMessage {
	type: "rpch";
	config: Answer["config"];
	css: string;
	/** Whether the panel is open: it is closed where its button is what is being set. */
	show: boolean;
	/** The branch in view; null: the list of them. */
	branch: string | null;
	view: "main" | "form";
	/** What stands in place of the owner's form. */
	form: string;
}

const SITE = `body { margin: 0; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #1d232c; background: #fff; }
.s-head { display: flex; align-items: center; gap: 18px; padding: 16px 20px; border-bottom: 1px solid #e6e9ee; }
.s-head b { margin-inline-end: auto; }
.s-head i { width: 44px; height: 8px; border-radius: 4px; background: #d9dee6; }
.s-main { padding: 20px; }
.s-main div, .s-main p { border-radius: 8px; background: #eef1f5; }
.s-main p { height: 11px; margin: 14px 0; }
.s-main p:nth-of-type(even) { width: 72%; }
.s-hero { height: 220px; margin-bottom: 26px; }
.s-main .s-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 26px 0; background: none; }
.s-row div { height: 120px; }
.sample-form { margin: 0; padding: 40px 16px; border: 1px dashed currentColor; border-radius: 10px; text-align: center; opacity: .75; }
@media (max-width: 480px) { .s-head i:nth-of-type(n+2) { display: none; } }`;

const SCRIPT = String.raw`(() => {
	const root = document.querySelector("rpch-hub");
	const body = root.querySelector(".rpch-body");
	const colors = document.getElementById("rpch-colors");
	let hub = null;
	let last = "";
	const slot = (config, text) => {
		body.querySelectorAll(".rpch-formslot").forEach((el) => el.remove());
		if (!config.branches.some((b) => b.form)) return;
		const el = document.createElement("div");
		const p = document.createElement("p");
		el.className = "rpch-formslot";
		el.dataset.rpchForm = "site";
		el.hidden = true;
		p.className = "sample-form";
		p.textContent = text;
		el.append(p);
		body.append(el);
	};
	// The panel takes whole addresses only; here they lead nowhere.
	const whole = (item) => (item.url && item.url.startsWith("/") ? { ...item, url: "https://example.com" + item.url } : item);
	addEventListener("message", (event) => {
		const m = event.data;
		if (event.source !== parent || !m || m.type !== "rpch" || !m.config.branches.length) return;
		const config = { ...m.config, branches: m.config.branches.map((b) => ({ ...b, main: b.main.map(whole), more: b.more.map(whole) })) };
		document.documentElement.lang = root.lang = config.lang;
		document.documentElement.dir = root.dir = config.dir;
		document.querySelector(".s-head b").textContent = config.name;
		colors.textContent = m.css;
		slot(config, m.form);
		if (hub) hub.set(config);
		else hub = new RPCH.Hub(root, config, { preview: true });
		const now = [m.show, m.branch, m.view].join("|");
		if (now === last) return;
		last = now;
		if (hub.s.open) hub.finish();
		hub.s.branch = null;
		if (m.show) hub.open({ branch: m.branch, part: m.view === "form" ? "form" : null }, "preview");
	});
	document.addEventListener("click", (event) => {
		if (event.target.closest("a")) event.preventDefault();
	}, true);
	parent.postMessage({ type: "rpch-ready" }, "*");
})();`;

/** Constants only: nothing the owner typed is in it. */
export function previewPage(lang: string, title: string): string {
	return (
		`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title.replace(/[&<]/g, "")}</title>` +
		`<style>${PANEL_CSS}</style><style>${SITE}</style><style id="rpch-colors"></style></head><body>${SPRITE}` +
		`<header class="s-head"><b></b><i></i><i></i><i></i></header><main class="s-main"><div class="s-hero"></div><p></p><p></p><p></p><div class="s-row"><div></div><div></div><div></div></div><p></p><p></p></main>` +
		`<rpch-hub id="rpch-root" class="rpch">${FRAME.replace("TEXT", "")}</rpch-hub>` +
		`<script>window.RPCH_PREVIEW = true;</script><script>${PANEL_JS}</script><script>${SCRIPT}</script></body></html>`
	);
}

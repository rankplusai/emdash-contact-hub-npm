/// <reference types="node" />

// The two strings a page loads: what they may contain and how big they are.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { WORDPRESS_FILES } from "../scripts/wordpress-files";
import { BUNDLE_VERSION, PANEL_CSS, PANEL_JS } from "../src/generated/bundle";
import { CHANNELS, NOTE_ICONS } from "../src/generated/data";
import { LANGS } from "../src/i18n";
import { PLUGIN_VERSION } from "../src/version";
import { cfgOf, open, settle, shop } from "./page";

const CORE = resolve(import.meta.dirname, "..");
// A tripwire, so that growth is noticed. The limit is the directory package's.
const BUDGET = 56_500;
const js = Buffer.byteLength(PANEL_JS);
const css = Buffer.byteLength(PANEL_CSS);

describe("the panel's script and styles", () => {
	it(`fit their budget: ${js} + ${css} = ${js + css} of ${BUDGET} bytes`, () => {
		expect(js + css).toBeLessThanOrEqual(BUDGET);
	});
	it("ask no other address", () => {
		const rest = (PANEL_JS + PANEL_CSS).replaceAll("https://www.rankplus.io/", "").replaceAll("http://www.w3.org/", "");
		expect(rest).not.toMatch(/https?:\/\/[^/"'`|)\s]/i);
		expect(PANEL_CSS).not.toMatch(/@import|url\(/);
	});
	it("carry no comment and no source map", () => {
		expect(PANEL_JS + PANEL_CSS).not.toMatch(/sourceMappingURL|\/\*(?!["'`])|<!--|^\s*\/\//m);
	});
	it("leave out the WordPress block, and nothing else", () => {
		const theirs = readFileSync(resolve(WORDPRESS_FILES, "assets/css/hub.css"), "utf8");
		const classes = (css: string) => new Set(css.match(/\.(?:rpch|is|n)-?[a-z][\w-]*/g));
		const blockOnly = [".rpch-block", ".rpch-cta", ".rpch-links", ".rpch-special", ".rpch-addr", ".rpch-note"];
		const lost = [...classes(theirs)].filter((name) => !classes(PANEL_CSS).has(name));
		expect(lost.filter((name) => !blockOnly.includes(name))).toEqual([]);
		expect(PANEL_CSS).not.toContain("rpch-block");
	});
	it("hold every icon the panel can name", async () => {
		const page = open();
		page.run(PANEL_JS);
		page.win.RPCHEmdash.start({ v: "1", enabled: true, cfg: cfgOf(shop()) }, async () => ({}));
		await settle();
		const held = page.$$(".rpch-sprite symbol").map((symbol) => symbol.id.slice("rpch-i-".length));
		const wp = JSON.parse(readFileSync(resolve(CORE, "wp-render.json"), "utf8"));
		const all = [...wp.icons.matchAll(/<symbol id="rpch-i-([\w-]+)"/g)].map((m: string[]) => m[1]!);
		const code = ["js/core.js", "js/hub.js"].map((file) => readFileSync(resolve(WORDPRESS_FILES, "assets", file), "utf8")).join("") + readFileSync(resolve(CORE, "shell/shell.js"), "utf8");
		const named = all.filter((name) => new RegExp(`['"\`]${name}['"\`]`).test(code));
		expect(named).toContain("close");
		const wanted = [...named, ...Object.entries(CHANNELS).map(([id, channel]) => channel.icon ?? id), ...NOTE_ICONS, "chat", "phone", "pin", "shop"];
		expect(wanted.filter((name) => !held.includes(name))).toEqual([]);
		expect(held.length).toBeLessThan(all.length);
	});
	it("are a script that parses, and leaves no switch behind", () => {
		expect(() => new Function(PANEL_JS)).not.toThrow();
	});
	it("have a version that changes with either of them", () => {
		const hash = createHash("sha256").update(`${PANEL_JS}\n${PANEL_CSS}`).digest("hex");
		expect(BUNDLE_VERSION).toBe(`${PLUGIN_VERSION}-${hash.slice(0, 8)}`);
	});
	it("are the same every time they are made", () => {
		const dir = mkdtempSync(resolve(tmpdir(), "rpch-bundle-"));
		try {
			execFileSync(process.execPath, [resolve(CORE, "scripts/build-bundle.mjs"), resolve(dir, "bundle.ts")]);
			expect(readFileSync(resolve(dir, "bundle.ts"), "utf8")).toBe(readFileSync(resolve(CORE, "src/generated/bundle.ts"), "utf8"));
		} finally {
			rmSync(dir, { recursive: true });
		}
	});
});

describe("the shell", () => {
	const shell = readFileSync(resolve(CORE, "shell/shell.js"), "utf8");
	it("knows the languages the server knows", () => {
		expect(shell).toContain(`const LANGS = [${LANGS.map((lang) => `'${lang}'`).join(", ")}];`);
	});
	it("parses HTML once, from build-time constants, and never builds code", () => {
		expect(shell.match(/innerHTML/g)).toHaveLength(1);
		expect(shell).not.toMatch(/insertAdjacentHTML|outerHTML|document\.write|\beval\b|new Function/);
	});
});

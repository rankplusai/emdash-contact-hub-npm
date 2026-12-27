/// <reference types="node" />

// A snippet that was pasted into a layout stays there, whatever version of the
// plugin the site runs later. released-snippets/ holds every one that was
// released; each must work with today's routes and panel.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { configRoute, type Host, panelRoute } from "../src/handlers";
import { loaderSnippet } from "../src/loader";
import { DIRECTORY_ID } from "./directory-id";
import { memory } from "./memory";
import { open, settle, shop } from "./page";

const FOLDER = resolve(import.meta.dirname, "released-snippets");
// SHA-256 of every released file's bytes. A line is added on release day, never changed.
const RELEASED: Record<string, string> = {
	"1.0.0.txt": "9a82ea567a7302ccbe04978fb67ee317b44a02a27fcc9b83d97f236f02c079ff",
};

const files = readdirSync(FOLDER).filter((file) => file.endsWith(".txt")).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const read = (file: string) => readFileSync(resolve(FOLDER, file), "utf8");

it("the newest is today's: a changed loader needs a new file, next to the old ones", () => {
	for (const file of files) expect(file).toMatch(/^\d+\.\d+\.\d+\.txt$/);
	expect(read(files.at(-1)!)).toBe(loaderSnippet(DIRECTORY_ID));
});

it("a released snippet is never edited", () => {
	for (const [file, hash] of Object.entries(RELEASED)) expect(createHash("sha256").update(read(file)).digest("hex"), file).toBe(hash);
});

it.each(files)("the snippet of %s shows the panel", async (file) => {
	const page = open(undefined, undefined, "he");
	page.doc.head.innerHTML = "";
	const host: Host = { settings: memory({ rpch: shop() }), kv: memory(), siteName: "" };
	page.win.fetch = async (url: string) => new Response(JSON.stringify({ data: url.includes("/config") ? await configRoute(host, url) : panelRoute(url) }));
	page.run(/^<script is:inline>\n([\s\S]*)\n<\/script>$/.exec(read(file))![1]!);
	await settle(30);
	expect(page.$("rpch-hub")!.lang).toBe("he");
	page.$("[data-fab]")!.click();
	expect(page.$(".rpch-layer")!.hidden).toBe(false);
});

/// <reference types="node" />

// Reads dist/, which this package's `test` script builds first.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loaderScript } from "../../core/src/loader";
import { PLUGIN_ID, PLUGIN_VERSION } from "../../core/src/version";
import pkg from "../package.json";
import { createHost } from "./host";

const root = resolve(import.meta.dirname, "..");
const read = (name: string) => readFileSync(resolve(root, name), "utf8");
const files = readdirSync(resolve(root, "dist"), { recursive: true }) as string[];

/** What a file takes from elsewhere. The panel's script is a text in it, and imports nothing. */
const imports = (code: string) => [...new Set([...code.matchAll(/^\s*(?:import|export)\b[^;\n]*?\bfrom\s*["']([^"']+)["']|\b(?:import|require)\s*\(\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm)].map((m) => m[1] ?? m[2] ?? m[3]))].sort();

describe("dist/", () => {
	it("has the two modules and their types, and no source map", () => {
		expect(files.sort()).toEqual(["admin.d.mts", "admin.mjs", "index.d.mts", "index.mjs"]);
	});

	it("takes only what the site has: the server's part from EmDash, the screen's from EmDash and React", () => {
		expect(imports(read("dist/index.mjs"))).toEqual(["emdash"]);
		expect(imports(read("dist/index.d.mts"))).toEqual(["emdash"]);
		expect(imports(read("dist/admin.mjs"))).toEqual(["emdash/plugin-utils", "react", "react/jsx-runtime"]);
		for (const from of imports(read("dist/admin.d.mts"))) expect(from).toMatch(/^react/);
	});

	it.each(files)("%s says nothing about the machine it was built on", (name) => {
		const code = read(`dist/${name}`);
		for (const text of ["/Users/", "/home/", "file://", "sourceMappingURL", "wp-render"]) expect(code).not.toContain(text);
	});

	it("works in EmDash under the package's own name", async () => {
		// As the site's configuration and EmDash import it.
		const name: string = pkg.name;
		const built = (await import(name)) as typeof import("../src/index");
		expect(built.contactHub()).toMatchObject({ entrypoint: name, adminEntry: `${name}/admin`, version: pkg.version });
		const host = await createHost(built.createPlugin());
		expect(await host.fragments("/")).toMatchObject([{ code: loaderScript(PLUGIN_ID) }]);
		expect((await host.request("config")).status).toBe(200);
		await host.dispose();
		const screen = (await import(`${name}/admin`)) as typeof import("../src/admin/index");
		// EmDash draws the page the descriptor names.
		expect(Object.keys(screen.pages)).toEqual(built.contactHub().adminPages!.map((page) => page.path));
	});
});

describe("the npm package", () => {
	it("holds only what a site needs", () => {
		const [packed] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: root, encoding: "utf8" })) as [{ files: { path: string }[] }];
		expect(packed.files.map((file) => file.path).sort()).toEqual(["LICENSE", "README.md", "package.json", ...files.map((name) => `dist/${name}`)].sort());
	});

	it("runs nothing when it is installed, and brings nothing along", () => {
		for (const script of ["preinstall", "install", "postinstall", "prepare"]) expect(pkg.scripts).not.toHaveProperty(script);
		expect(pkg).not.toHaveProperty("dependencies");
		expect(pkg.peerDependencies).toEqual({ emdash: ">=1.8.0", react: "^18.0.0 || ^19.0.0" });
	});

	it("has one version, and names its source repository", () => {
		expect(pkg.version).toBe(PLUGIN_VERSION);
		expect(pkg.repository).toEqual({ type: "git", url: "git+https://github.com/rankplusai/emdash-contact-hub-npm.git" });
		expect(read("README.md")).toContain("Source: <https://github.com/rankplusai/emdash-contact-hub-npm>");
	});

	it("has the whole licence", () => {
		const licence = read("LICENSE");
		expect(licence.trimStart()).toMatch(/^GNU GENERAL PUBLIC LICENSE\s+Version 2, June 1991/);
		expect(licence).toContain("END OF TERMS AND CONDITIONS");
		expect(licence).toContain("How to Apply These Terms to Your New Programs");
	});
});

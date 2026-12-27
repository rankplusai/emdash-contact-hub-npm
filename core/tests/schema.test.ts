import { describe, expect, it } from "vitest";
import { samePath, schemaFor } from "../src/schema";
import { sanitize } from "../src/settings";
import { fromWordPress, wp } from "./wordpress";

const origin = "https://example.com";
const at = (path: string, locale: string | null = null) => ({ origin, path, locale });
/** PHP writes 40.0 as 40.0 and [] for an object. */
const graph = (s: ReturnType<typeof sanitize>, path: string) => schemaFor(s, at(path));

describe("structured data", () => {
	it.each((wp.cases.schema as any[]).map((c, n) => [n, c] as const))("is what WordPress prints, case %s", (_, c) => {
		expect(graph(fromWordPress(c.in), c.page ? `/branch-${c.page}/` : "/")).toEqual(c.out);
	});

	const s = sanitize({
		enabled: true,
		business: { name: "Tamar", logo: "/logo.png" },
		branches: [
			{ id: "a", name: "Loop", city: "Chicago", page: "/loop/" },
			{ id: "b", name: "North", city: "Chicago", page: "https://example.com/north" },
			{ id: "c", name: "Else", city: "Chicago", page: "https://other.example/loop/" },
			{ id: "d", name: "Secret", city: "Chicago", hidden: true, page: "/secret/" },
		],
	});
	const names = (path: string, locale: string | null = null) => {
		const data = schemaFor(s, at(path, locale));
		return data && (data["@graph"] as any[]).slice(1).map((node) => node.name);
	};

	it("names every visible branch on the home page, also in another language", () => {
		expect(names("/")).toEqual(["Tamar Loop", "Tamar North", "Tamar Else"]);
		expect(names("/he/", "he")).toEqual(names("/"));
		expect(names("/he", "he")).toEqual(names("/"));
		expect(names("/he/", "en")).toBeNull();
	});
	it("names one branch on its own page, and none elsewhere", () => {
		expect(names("/loop")).toEqual(["Tamar Loop"]);
		expect(names("/north/")).toEqual(["Tamar North"]);
		expect(names("/secret/")).toBeNull();
		expect(names("/about/")).toBeNull();
	});
	it("writes whole addresses", () => {
		const nodes = schemaFor(s, at("/"))!["@graph"] as any[];
		expect([nodes[0].logo, nodes[1].image, nodes[1].url, nodes[2].url]).toEqual([
			"https://example.com/logo.png", "https://example.com/logo.png", "https://example.com/loop/", "https://example.com/north",
		]);
	});
	it("is silent while switched off, and without an address (Review Focus 2)", () => {
		expect(schemaFor({ ...s, enabled: false }, at("/"))).toBeNull();
		expect(schemaFor(sanitize({ enabled: true, branches: [{ phones: [{ number: "+12125550142" }] }] }), at("/"))).toBeNull();
	});
	it("falls back to the site's name", () => {
		const data = schemaFor(sanitize({ enabled: true, branches: [{ city: "Chicago" }] }), { ...at("/"), siteName: "My site" });
		expect((data!["@graph"] as any[]).map((node) => node.name)).toEqual(["My site", "My site"]);
	});
});

describe("two paths are the same", () => {
	it.each([
		["/a", "/a/", true],
		["/a?x", "/a#y", true],
		["/%D7%90/", "/א", true],
		["/%", "/%", true],
		["/a", "/b", false],
		["/", "", true],
	])("%s and %s: %s", (a, b, same) => expect(samePath(a, b)).toBe(same));
});

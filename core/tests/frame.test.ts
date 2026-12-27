// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { branchText, frameHtml } from "../src/frame";
import { CATALOG } from "../src/generated/catalog.native";
import { setCatalog } from "../src/i18n";
import { sanitize } from "../src/settings";
import { fromWordPress, wp } from "./wordpress";

setCatalog(CATALOG);
const parse = (html: string) => {
	const box = document.createElement("div");
	box.innerHTML = html;
	return box;
};
const full = fromWordPress(wp.cases.sanitize[0].out);

describe("the branches as plain text", () => {
	it("say what a reader without scripts needs", () => {
		const box = parse(branchText(full, "en"));
		const [haifa, ny] = [...box.querySelectorAll("article")];
		expect(box.querySelectorAll("article")).toHaveLength(2);
		expect(haifa!.querySelector("h3 a")!.getAttribute("href")).toBe("/branch-5/");
		expect(haifa!.textContent).toContain("1 Panorama Rd, Haifa");
		expect(haifa!.textContent).toContain("Free parking");
		expect(haifa!.querySelector('a[href="tel:+97245550142"]')!.textContent).toBe("04-555-0142");
		expect(haifa!.textContent).not.toContain("nonsense");
		expect([...haifa!.querySelectorAll("tr")].map((row) => row.textContent)[0]).toBe("Sunday07:00–13:00, 16:00–21:00");
		expect(haifa!.querySelector(".rpch-special")!.textContent).toMatch(/New Year, .*2099 – .*2100: Closed/);
		expect(ny!.querySelector('a[href="#contact-hub-branch-new-york"]')).toBeTruthy();
		expect(ny!.querySelector("table")).toBeNull();
		expect(box.textContent).not.toContain("Secret");
	});
	it("give map links where the panel's own links are off", () => {
		const box = parse(branchText({ ...full, open: { ...full.open, anchors: false } }, "en"));
		expect(box.querySelector('a[href^="#contact-hub"]')).toBeNull();
		expect(box.querySelector('a[href^="https://waze.com/"]')).toBeTruthy();
	});
	it("stop at twenty branches", () => {
		const many = sanitize({ enabled: true, branches: Array.from({ length: 30 }, (_, n) => ({ city: `City ${n}` })) });
		expect(parse(branchText(many, "en")).querySelectorAll("article")).toHaveLength(20);
	});
	it("leave out a branch with nothing to say", () => {
		expect(branchText(sanitize({ enabled: true, open: { anchors: false } }), "en")).toBe("");
	});
	it("never let a text become markup", () => {
		const evil = `"><img src=x onerror=alert(1)>'&lt;b&gt;`;
		// Past the sanitizer, as if it had let everything through.
		const s = structuredClone(full);
		const b = s.branches[0]!;
		Object.assign(b, { name: evil, slug: evil, street: evil, city: evil, email: evil, page: `/${evil}` });
		b.phones = [{ number: "04-555-0142", label: evil }];
		b.notes = [{ icon: "note", text: evil }];
		b.special = [{ date: "2099-01-01", to: "", label: evil, ranges: [] }];
		b.order = [{ ch: "wolt", url: "https://wolt.com/x", label: evil }];
		s.branches = [b];
		const html = frameHtml("en", branchText(s, "en"));
		const box = parse(html);
		expect(box.querySelectorAll("img, script, [onerror], b")).toHaveLength(0);
		expect(box.querySelector("h3")!.textContent).toBe(evil);
	});
});

describe("the frame", () => {
	it("is what hub.js looks for, closed, in the page's direction", () => {
		const box = parse(frameHtml("he", "<p>x</p>"));
		const root = box.querySelector("rpch-hub")!;
		expect([root.id, root.className, root.getAttribute("dir"), root.getAttribute("lang")]).toEqual(["rpch-root", "rpch", "rtl", "he"]);
		for (const part of ["fabwrap", "layer", "panel", "top", "body", "view", "nav", "say"]) expect(root.querySelectorAll(`.rpch-${part}`)).toHaveLength(1);
		expect(root.querySelector(".rpch-layer")!.hasAttribute("hidden")).toBe(true);
		expect(root.querySelector(".rpch-view")!.innerHTML).toBe("<p>x</p>");
	});
});

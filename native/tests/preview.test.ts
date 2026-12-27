// The page inside the live preview, with the real panel in it.

import { describe, expect, it } from "vitest";
import { answer } from "../../core/src/checks";
import { open, settle, shop } from "../../core/tests/page";
import { previewPage } from "../src/admin/preview-page";

const message = (change: object = {}, more: object = {}) => {
	const { config, css } = answer(shop(change), "en");
	return { type: "rpch", config, css, show: true, branch: "loop", view: "main", form: "Your form opens here.", ...more };
};

function frame() {
	const page = open("https://example.com/", "");
	const html = previewPage("en", "Live preview");
	const doc = page.doc;
	const still = html.replace(/<script>[\s\S]*?<\/script>/g, "");
	doc.head.innerHTML = still.slice(still.indexOf("<head>") + 6, still.indexOf("</head>"));
	doc.body.innerHTML = still.slice(still.indexOf("<body>") + 6, still.indexOf("</body>"));
	for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) page.run(code!);
	const send = async (data: unknown, source: unknown = page.win.eval("parent")) => {
		page.win.dispatchEvent(new page.win.MessageEvent("message", { data, source }));
		await settle(5);
	};
	return { page, send };
}

describe("the page in the preview", () => {
	it("asks for no other address", () => {
		const html = previewPage("en", "Live preview");
		expect(html).not.toMatch(/\s(?:src|href)="(?!#)/);
		expect(html).toMatch(/^<!doctype html>/);
	});

	it("draws the panel, open, and every change after it", async () => {
		const { page, send } = frame();
		await send(message());
		expect(page.$(".rpch-layer")!.hidden).toBe(false);
		expect(page.$(".rpch-top")!.textContent).toContain("Loop");
		await send(message({ branches: [{ id: "loop", slug: "loop", name: "Old Town", city: "Chicago", phones: [{ number: "(312) 555-0142" }] }, { id: "north", slug: "north", name: "North" }] }));
		expect(page.$(".rpch-top")!.textContent).toContain("Old Town");
		expect(page.errors).toEqual([]);
	});

	it("shows the button alone where the button is what is being set", async () => {
		const { page, send } = frame();
		await send(message({}, { show: false }));
		expect(page.$(".rpch-layer")!.hidden).toBe(true);
		expect(page.$(".rpch-fabwrap")!.children.length).toBeGreaterThan(0);
	});

	it("turns with the language, and survives a form that comes and goes", async () => {
		const { page, send } = frame();
		await send(message());
		await send(message({ business: { name: "Tamar", form: "" } }));
		const { config, css } = answer(shop(), "he");
		await send({ ...message(), config, css });
		expect(page.$("rpch-hub")!.dir).toBe("rtl");
		expect(page.errors).toEqual([]);
	});

	it("listens to the settings screen alone", async () => {
		const { page, send } = frame();
		await send(message(), {});
		await send({ type: "other" });
		await send(null);
		expect(page.$(".rpch-layer")!.hidden).toBe(true);
		expect(page.errors).toEqual([]);
	});

	it("leads nowhere", async () => {
		const { page, send } = frame();
		await send(message());
		const link = page.$<HTMLAnchorElement>("a[href]")!;
		const event = new page.win.MouseEvent("click", { bubbles: true, cancelable: true });
		link.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
	});
});

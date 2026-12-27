// What the visitor's browser gets: finished links and texts, nothing to check
// or build again (the WordPress plugin's RPCH_Config). Every string is plain
// text; hub.js writes it with textContent.

import { channel, idsOf, mapUrl, resolve } from "./channels";
import { type Range, type Special, upcoming } from "./hours";
import { dayNames, isRtl, type Lang, tr, visitorTexts } from "./i18n";
import { addressLine, type Branch, type NoteIcon, type Settings, visible } from "./settings";

export interface Item {
	id: string;
	icon: string;
	label: string;
	value: string;
	url: string;
	booking: boolean;
}

export interface PublicBranch {
	id: string;
	slug: string;
	name: string;
	address: string;
	lat: number | null;
	lng: number | null;
	tz: string;
	hours: Range[][];
	special: Special[];
	notes: { icon: NoteIcon; text: string }[];
	main: (Item | { id: "form" })[];
	more: Item[];
	maps: Item[];
	order: Item[];
	/** "site": the form marked in the layout. */
	form: "" | "site";
}

export interface PublicConfig {
	lang: Lang;
	dir: "rtl" | "ltr";
	h12: boolean;
	weekStart: number;
	days: string[];
	name: string;
	logo: string;
	mainBranch: string;
	branches: PublicBranch[];
	social: Item[];
	open: { fabDesktop: boolean; fabMobile: boolean; anchors: boolean };
	/** Pages that have the button; the shell applies it, because one answer serves them all. */
	where: { rule: Settings["open"]["rule"]; pages: string[] };
	design: Omit<Settings["design"], "color">;
	/** The side of the accessibility button; only the page can tell, so the shell fills it in. */
	a11y: "" | "left" | "right";
	credit: boolean;
	t: Record<string, string>;
}

export const businessName = (s: Settings, siteName = ""): string => s.business.name || siteName;

/** The country a branch's numbers are read in, and its first message. */
export const contextOf = (s: Settings, b: Branch): { country: string; message: string } => ({
	country: b.country || s.business.country,
	message: b.message || s.business.message,
});

/** How the site writes times and where its week begins: the owner's choice, else the country's custom. */
export function clockOf(s: Settings, lang: Lang): { h12: boolean; weekStart: number } {
	const { clock, weekStart, country } = s.business;
	// Newer than the type library: missing means a 24-hour clock and Sunday.
	const locale = new Intl.Locale(country ? `und-${country}` : lang) as Intl.Locale & {
		getHourCycles?(): string[];
		getWeekInfo?(): { firstDay: number };
	};
	return {
		h12: clock === "auto" ? locale.getHourCycles?.()[0] === "h12" : clock === "12",
		weekStart: weekStart === "auto" ? (locale.getWeekInfo?.().firstDay ?? 7) % 7 : Number(weekStart),
	};
}

/** One link for the panel, or null. */
function item(lang: Lang, id: string, raw: string, ctx = {}, label = ""): Item | null {
	const c = channel(id);
	const r = resolve(id, raw, ctx);
	if (!c || !r.ok) return null;
	let value = r.show;
	if (c.kind === "phone") value = raw.trim();
	else if (c.group === "order") value = c.booking ? tr(lang, "Book a table") : tr(lang, "Order online");
	return { id, icon: c.icon ?? id, label: label || tr(lang, c.verb ?? c.name), value, url: r.url, booking: c.booking === true };
}

function publicBranch(s: Settings, b: Branch, lang: Lang, siteName: string): PublicBranch {
	const ctx = contextOf(s, b);
	const address = addressLine(b);
	const maps: Item[] = [];
	for (const id of idsOf("navigate")) {
		const url = s.maps[id] ? mapUrl(id, b.lat, b.lng, address) : "";
		if (url) maps.push({ id, icon: id, label: tr(lang, channel(id)!.name), value: address || tr(lang, "Directions"), url, booking: false });
	}
	const typed = (id: string): string =>
		id === "phone" ? (b.phones[0]?.number ?? "") : channel(id)!.per === "business" ? s.business[id as "telegram"] : b[id as "email"];
	const contact = idsOf("contact").map((id) => [id, item(lang, id, typed(id), ctx)] as const);
	const order = b.order.map((o) => item(lang, o.ch, o.url, {}, o.label)).filter((o) => o !== null);

	// The panel shows a marked form itself; the owner's own page is a link like any other.
	const choice = b.form || s.business.form;
	const formUrl = b.form === "link" ? b.formUrl : s.business.formUrl;
	const formLink: Item | null =
		choice === "link" && formUrl
			? { id: "formlink", icon: "form", label: tr(lang, "Send a message"), value: tr(lang, "Write to us here"), url: formUrl, booking: false }
			: null;

	const links = [...maps, ...contact.map(([, link]) => link), ...order].filter((link) => link !== null);
	const main = s.main
		.map((id) => (id === "form" ? (choice === "site" ? { id } : formLink) : links.find((link) => link.id === id)))
		.filter((link) => !!link) as PublicBranch["main"];
	const used = main.map((link) => link.id);
	const more: (Item | null)[] = [];
	for (const [id, link] of contact) {
		if (link && !used.includes(id)) more.push(id === "phone" ? { ...link, label: tr(lang, "Phone") } : link);
		if (id === "phone") more.push(...b.phones.slice(1).map((p) => item(lang, "phone", p.number, ctx, p.label || tr(lang, "Phone"))));
	}
	if (!used.includes("formlink")) more.push(formLink);

	return {
		id: b.id,
		slug: b.slug,
		name: b.name || b.city || businessName(s, siteName),
		address,
		lat: b.lat === "" ? null : Number(b.lat),
		lng: b.lng === "" ? null : Number(b.lng),
		tz: b.tz,
		hours: b.hours,
		// From yesterday: its hours may run past midnight into today.
		special: upcoming(b.special, b.tz, "yesterday"),
		notes: b.notes,
		main,
		more: more.filter((link) => link !== null),
		maps,
		order,
		form: choice === "site" ? "site" : "",
	};
}

export function buildConfig(s: Settings, lang: Lang, siteName = ""): PublicConfig {
	const { color: _, ...design } = s.design;
	const { rule, pages, ...open } = s.open;
	return {
		lang,
		dir: isRtl(lang) ? "rtl" : "ltr",
		...clockOf(s, lang),
		days: dayNames(lang),
		name: businessName(s, siteName),
		logo: s.business.logo,
		mainBranch: s.business.mainBranch,
		branches: visible(s).map((b) => publicBranch(s, b, lang, siteName)),
		social: idsOf("social").map((id) => item(lang, id, s.business.social[id] ?? "")).filter((link) => link !== null),
		open,
		where: { rule, pages },
		design,
		a11y: "",
		credit: s.credit,
		t: visitorTexts(lang),
	};
}

// The npm package's server HTML: the panel's frame with the branches' details
// in it as real text, for whoever reads the page without running scripts.
// hub.js draws over them. Everything an owner typed is escaped here.

import { channel, idsOf, mapUrl, resolve } from "./channels";
import { businessName, clockOf, contextOf } from "./config";
import { anyHours, hoursText, upcoming } from "./hours";
import { dayNames, isRtl, type Lang, tr } from "./i18n";
import { FRAME } from "./markup";
import { addressLine, type Branch, type Settings, visible } from "./settings";

/** A chain has its own page for the rest. */
const MAX_BRANCHES = 20;
const MAX_SPECIAL = 6;

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
const esc = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

const a = (url: string, text: string): string =>
	`<a href="${esc(url)}"${url.startsWith("https:") ? ' target="_blank" rel="noopener"' : ""}>${esc(text)}</a>`;
const li = (html: string): string => `<li>${html}</li>`;
const p = (cls: string, text: string): string => `<p class="${cls}"><bdi>${esc(text)}</bdi></p>`;

/** The usual week, with coming special dates under it. */
function week(b: Branch, clock: { h12: boolean; weekStart: number }, lang: Lang): string {
	const names = dayNames(lang);
	const rows = names.map((_, n) => {
		const day = (clock.weekStart + n) % 7;
		return `<tr><th scope="row">${esc(names[day]!)}</th><td>${esc(hoursText(b.hours[day]!, clock.h12, lang))}</td></tr>`;
	});
	const format = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" });
	const special = upcoming(b.special, b.tz).slice(0, MAX_SPECIAL).map((s) => {
		const when = [s.date, s.to].filter(Boolean).map((date) => format.format(new Date(date))).join(" – ");
		return li(esc(`${s.label && `${s.label}, `}${when}: ${hoursText(s.ranges, clock.h12, lang)}`));
	});
	return (
		`<table class="rpch-week" aria-label="${esc(tr(lang, "Opening hours"))}"><tbody>${rows.join("")}</tbody></table>` +
		(special.length ? `<ul class="rpch-special">${special.join("")}</ul>` : "")
	);
}

function card(s: Settings, b: Branch, lang: Lang, siteName: string): string {
	const address = addressLine(b);
	const ctx = { country: contextOf(s, b).country };
	const body = [
		...(address ? [p("rpch-addr", address)] : []),
		...b.notes.map((note) => p("rpch-note", note.text)),
		...(anyHours(b.hours) ? [week(b, clockOf(s, lang), lang)] : []),
	];
	const links: string[] = [];
	for (const { number, label } of b.phones) {
		const r = resolve("phone", number, ctx);
		if (r.ok) links.push(li(`${label && `${esc(label)} `}<bdi>${a(r.url, number)}</bdi>`));
	}
	const email = resolve("email", b.email);
	if (email.ok) links.push(li(a(email.url, email.show)));
	for (const o of b.order) {
		const r = resolve(o.ch, o.url);
		if (r.ok) links.push(li(a(r.url, o.label || tr(lang, channel(o.ch)!.name))));
	}
	if (s.open.anchors) {
		// The same words stand on every card, so the link's name says whose they are.
		const text = tr(lang, "All contact options");
		links.push(li(`<a href="#contact-hub-branch-${esc(b.slug)}"${b.name && ` aria-label="${esc(`${text}, ${b.name}`)}"`}>${esc(text)}</a>`));
	} else {
		for (const id of idsOf("navigate")) {
			const url = s.maps[id] ? mapUrl(id, b.lat, b.lng, address) : "";
			if (url) links.push(li(a(url, tr(lang, channel(id)!.name))));
		}
	}
	if (!body.length && !links.length) return "";
	const name = esc(b.name || businessName(s, siteName));
	return (
		`<article><h3>${b.page ? `<a href="${esc(b.page)}">${name}</a>` : name}</h3>${body.join("")}` +
		`${links.length ? `<ul class="rpch-links">${links.join("")}</ul>` : ""}</article>`
	);
}

/** The visible branches, as escaped HTML. */
export function branchText(s: Settings, lang: Lang, siteName = ""): string {
	return visible(s).slice(0, MAX_BRANCHES).map((b) => card(s, b, lang, siteName)).join("");
}

/** `text` must be HTML already: branchText(). */
export function frameHtml(lang: Lang, text = ""): string {
	return `<rpch-hub id="rpch-root" class="rpch" dir="${isRtl(lang) ? "rtl" : "ltr"}" lang="${lang}">${FRAME.replace("TEXT", () => text)}</rpch-hub>`;
}

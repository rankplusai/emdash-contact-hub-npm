// Structured data for the branches: the WordPress plugin's RPCH_Schema.

import { channel, idsOf, resolve } from "./channels";
import { businessName, contextOf } from "./config";
import { FOOD } from "./generated/data";
import { anyHours, hoursSchema } from "./hours";
import { type Branch, decodePath, mainIndex, type Settings, visible } from "./settings";

type Node = Record<string, unknown>;

export interface Page {
	/** The site's own address, without a last slash. */
	origin: string;
	path: string;
	/** The page's language: "/he/" is a home page too. */
	locale?: string | null;
	siteName?: string;
}

const plain = (path: string): string => decodePath(path.replace(/[?#].*$/, "")).replace(/\/+$/, "");

/** Whether two paths lead to the same page. */
export const samePath = (a: string, b: string): boolean => plain(a) === plain(b);

const whole = (address: string, origin: string): string => (address.startsWith("/") ? origin + address : address);

/** Without what is empty. */
const filled = (node: Node): Node => Object.fromEntries(Object.entries(node).filter(([, value]) => value));

/** The branches this page is about: all on the home page, one on its own page. */
function here(s: Settings, page: Page): Branch[] {
	if (!s.enabled) return [];
	if (samePath(page.path, "/") || (page.locale && samePath(page.path, `/${page.locale}`))) return visible(s);
	return visible(s).filter((b) => {
		if (!b.page) return false;
		const own = new URL(b.page, page.origin);
		return own.origin === new URL(page.origin).origin && samePath(own.pathname, page.path);
	});
}

function shown(id: string, value: string, ctx = {}): string {
	const r = resolve(id, value, ctx);
	return r.ok ? r.show : "";
}
const phoneOf = (s: Settings, b: Branch): string => shown("phone", b.phones[0]?.number ?? "", contextOf(s, b));

function addressOf(s: Settings, b: Branch): Node | null {
	if (!b.street && !b.city) return null;
	return {
		"@type": "PostalAddress",
		...filled({ streetAddress: b.street, addressLocality: b.city, addressRegion: b.region, postalCode: b.postal, addressCountry: contextOf(s, b).country }),
	};
}

/** Official profiles; the owner's free link is not one. */
function profiles(s: Settings): string[] {
	const links = idsOf("social").flatMap((id) => {
		const r = resolve(id, s.business.social[id] ?? "");
		return r.ok && !channel(id)!.custom ? [r.url] : [];
	});
	return [...new Set([...links, ...s.business.profiles].map((url) => url.replaceAll(",", "%2C")))];
}

/** null for a branch with no address: that is no place a visitor can go to. */
function place(s: Settings, b: Branch, page: Page, org: string): Node | null {
	const address = addressOf(s, b);
	if (!address) return null;
	const name = businessName(s, page.siteName);
	const node: Node = {
		"@type": b.type,
		"@id": `${page.origin}/#location-${b.id}`,
		name: !b.name || b.name === name ? name : `${name} ${b.name}`,
		url: whole(b.page || "/", page.origin),
		address,
		parentOrganization: { "@id": org },
		...(b.lat && { geo: { "@type": "GeoCoordinates", latitude: Number(b.lat), longitude: Number(b.lng) } }),
		...filled({ telephone: phoneOf(s, b), email: shown("email", b.email), image: whole(s.business.logo, page.origin) }),
		...(anyHours(b.hours) && { openingHoursSpecification: hoursSchema(b.hours, b.special, b.tz) }),
	};
	const actions: Node[] = [];
	for (const o of b.order) {
		const c = channel(o.ch)!;
		const r = resolve(o.ch, o.url);
		if (!r.ok) continue;
		if (c.booking && FOOD.includes(b.type) && !node.acceptsReservations) node.acceptsReservations = r.url;
		// The owner's own link may lead anywhere, so it makes no claim here.
		else if (!c.custom) actions.push({ "@type": c.booking ? "ReserveAction" : "OrderAction", target: r.url });
	}
	if (actions.length) node.potentialAction = actions;
	return node;
}

export function schemaFor(s: Settings, page: Page): Node | null {
	const org = `${page.origin}/#organization`;
	const places = here(s, page).map((b) => place(s, b, page, org)).filter((node) => node !== null);
	if (!places.length) return null;
	const b = s.branches[mainIndex(s)]!;
	const same = profiles(s);
	const business = {
		"@type": "Organization",
		"@id": org,
		name: businessName(s, page.siteName),
		url: `${page.origin}/`,
		...filled({
			logo: whole(s.business.logo, page.origin),
			telephone: phoneOf(s, b),
			email: shown("email", b.email),
			address: addressOf(s, b),
			sameAs: same.length ? same : null,
		}),
	};
	return { "@context": "https://schema.org", "@graph": [business, ...places] };
}

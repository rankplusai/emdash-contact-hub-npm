// The settings, and their one sanitizer: the WordPress plugin's RPCH_Data. It
// rebuilds everything key by key, so nothing unknown is ever stored and every
// reader can trust the shape.

import { idsOf, channel } from "./channels";
import { CHANNELS, NOTE_ICONS, PHONE, TYPES } from "./generated/data";
import { type Range, ranges, type Special } from "./hours";
import { slug, text, trim, typed } from "./text";

export type FormChoice = "" | "site" | "link";
export type NoteIcon = (typeof NOTE_ICONS)[number];

export interface Branch {
	id: string;
	slug: string;
	hidden: boolean;
	type: string;
	name: string;
	street: string;
	city: string;
	region: string;
	postal: string;
	country: string;
	lat: string;
	lng: string;
	tz: string;
	phones: { number: string; label: string }[];
	whatsapp: string;
	sms: string;
	email: string;
	message: string;
	/** Seven lists, Sunday first. */
	hours: Range[][];
	special: Special[];
	notes: { icon: NoteIcon; text: string }[];
	order: { ch: string; url: string; label: string }[];
	/** "": the business's choice. */
	form: FormChoice | "none";
	formUrl: string;
	/** The branch's own page: an https address or a path. */
	page: string;
}

export interface Settings {
	version: 1;
	/** Whether visitors get anything at all. */
	enabled: boolean;
	business: {
		name: string;
		/** An https address or a path. */
		logo: string;
		country: string;
		mainBranch: string;
		message: string;
		/** "site": the element marked in the layout. "link": the page at formUrl. */
		form: FormChoice;
		formUrl: string;
		telegram: string;
		messenger: string;
		social: Record<string, string>;
		profiles: string[];
		clock: "auto" | "12" | "24";
		weekStart: "auto" | "0" | "1" | "6";
	};
	maps: Record<string, boolean>;
	/** Up to four main buttons: channel ids, or "form". */
	main: string[];
	branches: Branch[];
	open: {
		fabDesktop: boolean;
		fabMobile: boolean;
		anchors: boolean;
		rule: "all" | "only" | "except";
		/** Paths; "/blog/*" stands for /blog and everything below it. */
		pages: string[];
	};
	design: {
		color: string;
		shape: "pill" | "circle" | "square";
		icon: "chat" | "phone" | "pin" | "shop";
		label: string;
		size: "s" | "m" | "l";
		side: "auto" | "left" | "right";
		bottomDesktop: number;
		bottomMobile: number;
		theme: "light" | "dark" | "auto";
	};
	credit: boolean;
}

export const MAX_BRANCHES = 200;
export const MAX = { phones: 5, special: 100, notes: 12, order: 12, main: 4, profiles: 20, pages: 200 } as const;

export function blankBranch(id: string): Branch {
	return {
		id, slug: id, hidden: false, type: "LocalBusiness", name: "",
		street: "", city: "", region: "", postal: "", country: "", lat: "", lng: "", tz: "UTC",
		phones: [], whatsapp: "", sms: "", email: "", message: "",
		hours: [[], [], [], [], [], [], []], special: [], notes: [], order: [],
		form: "", formUrl: "", page: "",
	};
}

export function defaults(): Settings {
	return {
		version: 1,
		enabled: false,
		business: {
			name: "", logo: "", country: "", mainBranch: "main", message: "", form: "", formUrl: "",
			telegram: "", messenger: "", social: {}, profiles: [], clock: "auto", weekStart: "auto",
		},
		maps: { waze: true, googlemaps: true, applemaps: true },
		main: ["phone", "whatsapp", "googlemaps", "form"],
		branches: [blankBranch("main")],
		open: { fabDesktop: true, fabMobile: true, anchors: true, rule: "all", pages: [] },
		design: { color: "#1a66e8", shape: "pill", icon: "chat", label: "", size: "m", side: "auto", bottomDesktop: 24, bottomMobile: 20, theme: "light" },
		credit: true,
	};
}

/** The main branch: the chosen one, else the first. */
export const mainIndex = (s: Settings): number => Math.max(0, s.branches.findIndex((b) => b.id === s.business.mainBranch));

/** Branches visitors may see, in order. */
export const visible = (s: Settings): Branch[] => s.branches.filter((b) => !b.hidden);

/** The address as one line, for people. */
export const addressLine = (b: Branch): string =>
	[b.street, b.city, b.region && trim(`${b.region} ${b.postal}`)].filter(Boolean).join(", ");

// ---------------------------------------------------------------------------

type Fields = Record<string, unknown>;

/** Own properties of a plain object; anything else has none. */
function fields(v: unknown): Fields {
	return typeof v === "object" && v !== null && !Array.isArray(v) ? Object.assign(Object.create(null), v) : Object.create(null);
}
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const flag = (v: unknown): boolean => v === true || v === 1 || v === "1" || v === "true";
const pick = <T extends string>(v: unknown, among: readonly T[], base: T): T => among.find((item) => item === String(v)) ?? base;

const countryCode = (v: unknown): string => {
	const code = typeof v === "string" ? v.toUpperCase() : "";
	return Object.hasOwn(PHONE, code) ? code : "";
};

function coordinate(v: unknown, limit: number): string {
	const raw = typeof v === "string" || typeof v === "number" ? trim(String(v)).replaceAll(",", ".") : "";
	if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || Math.abs(Number(raw)) > limit) return "";
	return String(Number(Number(raw).toFixed(7)) || 0);
}

function date(v: unknown): string {
	if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "";
	const time = Date.parse(`${v}T00:00:00Z`);
	// A day the month does not have is refused, or moves on to the next month.
	return !Number.isNaN(time) && new Date(time).toISOString().startsWith(v) ? v : "";
}

const zones = new Map<string, boolean>();
/** A zone the visitor's browser will know too. */
function timeZone(v: unknown): string {
	if (typeof v !== "string" || !/^[A-Za-z][\w+/-]{1,63}$/.test(v)) return "UTC";
	let known = zones.get(v);
	if (known === undefined) {
		try {
			new Intl.DateTimeFormat("en", { timeZone: v });
			known = true;
		} catch {
			known = false;
		}
		if (zones.size < 1000) zones.set(v, known);
	}
	return known ? v : "UTC";
}

/** An https address, or a path on this site. Anything two readers could read differently is refused. */
export function webAddress(v: unknown): string {
	const raw = typed(v).replace(/^https:/i, "https:");
	if (!/^(?:\/(?!\/)|https:\/\/[^/?#@]+(?:[/?#]|$))[^\s<>"'\\]*$/i.test(raw)) return "";
	return raw.startsWith("/") || URL.canParse(raw) ? raw : "";
}

/** The path of an address, for the page rules. */
function pagePath(v: unknown): string {
	const address = webAddress(v);
	return (address.startsWith("/") ? address : address && decodePath(new URL(address).pathname)).replace(/[?#].*$/, "");
}

/** As people write it; as it came when it is not valid. */
export function decodePath(path: string): string {
	try {
		return decodeURI(path);
	} catch {
		return path;
	}
}

function unique(want: string, taken: Set<string>): string {
	let name = want;
	for (let n = 2; taken.has(name); n++) name = `${want}-${n}`;
	taken.add(name);
	return name;
}

const pixels = (v: unknown, base: number): number => {
	const n = typeof v === "string" || typeof v === "number" ? Number.parseInt(String(v), 10) || 0 : base;
	return Math.min(400, Math.max(8, n));
};

export function sanitize(input: unknown): Settings {
	const d = defaults();
	const raw = fields(input);
	const group = (name: "business" | "open" | "design" | "maps"): Fields => Object.assign(fields(d[name]), fields(raw[name]));
	const biz = group("business");
	const open = group("open");
	const design = group("design");
	const maps = group("maps");

	const social = fields(biz.social);
	const ids = new Set<string>();
	const slugs = new Set<string>();
	const branches = list(raw.branches).slice(0, MAX_BRANCHES).map((one) => {
		const b = branch(fields(one));
		b.id = unique(b.id || "branch", ids);
		b.slug = unique(b.slug || b.id, slugs);
		return b;
	});

	const main = Object.keys(CHANNELS).filter((id) => CHANNELS[id]!.group !== "social").concat("form");
	const color = typeof design.color === "string" ? design.color.toLowerCase() : "";
	const s: Settings = {
		version: 1,
		enabled: flag(raw.enabled),
		business: {
			name: text(biz.name),
			logo: webAddress(biz.logo),
			country: countryCode(biz.country),
			mainBranch: typeof biz.mainBranch === "string" ? biz.mainBranch : "",
			message: text(biz.message, 500),
			form: pick(biz.form, ["", "site", "link"], ""),
			formUrl: webAddress(biz.formUrl),
			telegram: typed(biz.telegram),
			messenger: typed(biz.messenger),
			social: Object.fromEntries(idsOf("social").map((id) => [id, typed(social[id])]).filter(([, v]) => v)),
			profiles: [...new Set(list(biz.profiles).map(typed).filter((p) => /^https?:\/\/[^\s<>"]+$/.test(p)))].slice(0, MAX.profiles),
			clock: pick(biz.clock, ["auto", "12", "24"], "auto"),
			weekStart: pick(biz.weekStart, ["auto", "0", "1", "6"], "auto"),
		},
		maps: Object.fromEntries(Object.keys(d.maps).map((id) => [id, flag(maps[id])])),
		main: [...new Set(Array.isArray(raw.main) ? raw.main : d.main)].filter((id) => main.includes(id)).slice(0, MAX.main),
		branches: branches.length ? branches : d.branches,
		open: {
			fabDesktop: flag(open.fabDesktop),
			fabMobile: flag(open.fabMobile),
			anchors: flag(open.anchors),
			rule: pick(open.rule, ["all", "only", "except"], "all"),
			pages: [...new Set(list(open.pages).map(pagePath).filter(Boolean))].slice(0, MAX.pages),
		},
		design: {
			color: /^#[a-f0-9]{6}$/.test(color) ? color : d.design.color,
			shape: pick(design.shape, ["pill", "circle", "square"], "pill"),
			icon: pick(design.icon, ["chat", "phone", "pin", "shop"], "chat"),
			label: text(design.label, 40),
			size: pick(design.size, ["s", "m", "l"], "m"),
			side: pick(design.side, ["auto", "left", "right"], "auto"),
			bottomDesktop: pixels(design.bottomDesktop, d.design.bottomDesktop),
			bottomMobile: pixels(design.bottomMobile, d.design.bottomMobile),
			theme: pick(design.theme, ["light", "dark", "auto"], "light"),
		},
		credit: raw.credit === undefined ? d.credit : flag(raw.credit),
	};
	// The main branch always exists and is never hidden.
	const first = s.branches[mainIndex(s)]!;
	s.business.mainBranch = first.id;
	first.hidden = false;
	return s;
}

function branch(input: Fields): Branch {
	const raw = Object.assign(fields(blankBranch("")), input);
	const lat = coordinate(raw.lat, 90);
	const lng = coordinate(raw.lng, 180);
	const each = <T>(v: unknown, max: number, one: (item: Fields) => T | null): T[] =>
		list(v).slice(0, max).map((item) => one(fields(item))).filter((item) => item !== null);
	const hours = list(raw.hours);
	return {
		id: typeof raw.id === "string" ? raw.id.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) : "",
		slug: slug(raw.slug),
		hidden: flag(raw.hidden),
		type: typeof raw.type === "string" && Object.hasOwn(TYPES, raw.type) ? raw.type : "LocalBusiness",
		name: text(raw.name, 120),
		street: text(raw.street),
		city: text(raw.city, 100),
		region: text(raw.region, 100),
		postal: text(raw.postal, 20),
		country: countryCode(raw.country),
		// One coordinate without the other points nowhere.
		lat: lng && lat,
		lng: lat && lng,
		tz: timeZone(raw.tz),
		phones: each(raw.phones, MAX.phones, (p) => {
			const number = typed(p.number);
			return number ? { number, label: text(p.label, 60) } : null;
		}),
		whatsapp: typed(raw.whatsapp),
		sms: typed(raw.sms),
		email: typed(raw.email),
		message: text(raw.message, 500),
		hours: Array.from({ length: 7 }, (_, day) => ranges(hours[day])),
		special: each(raw.special, MAX.special, (s) => {
			const from = date(s.date);
			const to = date(s.to);
			return from ? { date: from, to: to > from ? to : "", label: text(s.label, 60), ranges: ranges(s.ranges) } : null;
		}),
		notes: each(raw.notes, MAX.notes, (n) => {
			const note = text(n.text);
			return note ? { icon: pick(n.icon, NOTE_ICONS, "note"), text: note } : null;
		}),
		order: each(raw.order, MAX.order, (o) => {
			const url = typed(o.url);
			return url && channel(o.ch)?.group === "order" ? { ch: o.ch as string, url, label: text(o.label, 60) } : null;
		}),
		form: pick(raw.form, ["", "none", "site", "link"], ""),
		formUrl: webAddress(raw.formUrl),
		page: webAddress(raw.page),
	};
}

// ---------------------------------------------------------------------------
// storage

const KEY = "rpch";
/** EmDash keeps at most 1 MiB in one value. */
const MAX_BYTES = 900_000;

/** The part of EmDash's settings and key-value storage used here. */
export interface Store {
	getVersioned<T>(key: string): Promise<{ value: T; revision: string } | null>;
	compareAndSet(key: string, expected: string | null, value: unknown): Promise<{ applied: true; revision: string } | { applied: false }>;
	compareAndDelete(key: string, expected: string): Promise<{ applied: boolean }>;
}

export class TooBig extends Error {}

/** What is stored may be old or edited by hand, so it is checked like any input. */
export async function load(store: Store, key = KEY): Promise<{ settings: Settings; revision: string | null }> {
	const stored = await store.getVersioned<unknown>(key);
	return { settings: sanitize(stored?.value), revision: stored?.revision ?? null };
}

/** Saves over the revision that was read, and over no other. */
export async function save(
	store: Store,
	revision: string | null,
	input: unknown,
	key = KEY,
): Promise<{ saved: true; revision: string; settings: Settings } | { saved: false }> {
	const settings = sanitize(input);
	if (new TextEncoder().encode(JSON.stringify(settings)).length > MAX_BYTES) throw new TooBig("Contact Hub: the settings are too long to store");
	const result = await store.compareAndSet(key, revision, settings);
	return result.applied ? { saved: true, revision: result.revision, settings } : { saved: false };
}

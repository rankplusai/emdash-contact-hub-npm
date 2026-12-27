// Turns what the owner typed into a link: the WordPress plugin's
// RPCH_Channels, line for line. The list itself is generated from it.

import { CHANNELS, PHONE, SERVICE } from "./generated/data";
import { trim } from "./text";

export type Group = "contact" | "navigate" | "order" | "social";

export interface Channel {
	group: Group;
	per?: "branch" | "business";
	kind: "phone" | "email" | "link" | "map";
	name: string;
	verb?: string;
	url?: string;
	/** What comes before a first message. */
	text?: string;
	/** Short numbers such as *2345 work. */
	star?: boolean;
	example?: string;
	hosts?: readonly string[];
	/** The address a bare name is added to. */
	handle?: string;
	ll?: string;
	q?: string;
	booking?: boolean;
	icon?: string;
	/** The owner's own link: any address, with their own text. */
	custom?: boolean;
}

export type Resolved = { ok: true; url: string; show: string } | { ok: false; why: "empty" | "star" | "bad" | "host" | "home"; host?: string };

const MAX = 500;
const BAD = { ok: false, why: "bad" } as const;

const own = <T>(list: Readonly<Record<string, T>>, key: unknown): T | undefined =>
	typeof key === "string" && Object.hasOwn(list, key) ? list[key] : undefined;

export const channel = (id: unknown): Channel | undefined => own(CHANNELS, id);

export function idsOf(group: Group): string[] {
	return Object.keys(CHANNELS).filter((id) => CHANNELS[id]!.group === group);
}

/** PHP's rawurlencode(). */
const encode = (v: string): string =>
	encodeURIComponent(v.toWellFormed()).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export function resolve(id: string, value: unknown, ctx: { country?: string; message?: string } = {}): Resolved {
	const c = channel(id);
	const raw = typeof value === "string" || typeof value === "number" ? trim(String(value)) : "";
	if (!c || c.kind === "map" || new TextEncoder().encode(raw).length > MAX) return BAD;
	if (raw === "") return { ok: false, why: "empty" };
	if (c.kind === "phone") {
		const n = phone(raw, ctx.country ?? "");
		if (!n.ok) return BAD;
		if (n.digits === "" && !c.star) return { ok: false, why: "star" };
		let url = c.url!.replace("{tel}", n.tel).replace("{digits}", n.digits);
		if (c.text && ctx.message) url += c.text + encode(ctx.message);
		return { ok: true, url, show: n.tel };
	}
	if (c.kind === "email") return isEmail(raw) ? { ok: true, url: c.url + raw, show: raw } : BAD;
	return link(c, raw);
}

/** Also refuses the characters that end a mailto address. */
function isEmail(v: string): boolean {
	return (
		v.length <= 254 &&
		/^[^\s@<>"'?&(),:;[\]\\]{1,64}@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]{2,}$/i.test(v) &&
		!/^\.|\.\.|\.@/.test(v)
	);
}

/** A pasted address is good when it is a web address on a host we expect. */
function link(c: Channel, value: string): Resolved {
	let raw = value;
	if (c.handle && /^@?[A-Za-z0-9_.-]{2,60}$/.test(raw) && (raw.startsWith("@") || !raw.includes("."))) raw = c.handle + raw.replace(/^@+/, "");
	if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw.replace(/^\/+/, "")}`;
	// Anything two readers could read differently is refused outright.
	const m = /^https?:\/\/([^/?#]+)([^\s<>"'\\]*)$/iu.exec(raw);
	if (!m) return BAD;
	const host = m[1]!.toLowerCase();
	if (!/^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}[\p{L}\p{N}-]*$/u.test(host)) return BAD;
	const rest = m[2]!.startsWith("/") ? m[2]! : `/${m[2]}`;
	if (c.hosts) {
		if (!c.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return { ok: false, why: "host", host: c.hosts[0]! };
		if (/^\/+(?:#.*)?$/.test(rest)) return { ok: false, why: "home" };
	}
	const path = rest.replace(/[?#].*$/, "");
	return { ok: true, url: `https://${host}${rest}`, show: host.replace(/^www\./, "") + (path === "/" ? "" : path) };
}

/** A map link for a place, or "" when there is nothing to point at. */
export function mapUrl(id: string, lat: string, lng: string, address: string): string {
	const c = channel(id);
	if (c?.kind !== "map") return "";
	if (lat !== "" && lng !== "") return c.url + c.ll!.replace("{ll}", `${lat},${lng}`);
	return address === "" ? "" : c.url + c.q!.replace("{q}", () => encode(address));
}

const numbers = (list: string | undefined): number[] => (list ? list.split(",").map(Number) : []);

/** "050-1234567" in Israel becomes 972501234567. `digits` is "" for a star number. */
export function phone(value: string, country: string): { ok: boolean; digits: string; tel: string } {
	const bad = { ok: false, digits: "", tel: "" };
	// Digits typed on an Arabic or Persian keyboard are digits.
	const raw = value.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf));
	if (/\p{L}/u.test(raw)) return bad;
	const s = raw.replace(/[^\d+*]/g, "");
	if (/^\*\d{3,5}$/.test(s)) return { ok: true, digits: "", tel: s };
	if (!/^\+?\d+$/.test(s)) return bad;
	const [cc = "", trunk = "", list = ""] = (own(PHONE, country) ?? "||").split("|");
	const lengths = numbers(list);
	const service = numbers(own(SERVICE, country));
	// Service numbers such as 1-800 are written without the leading 0.
	const fits = (n: string, wasCut = false) => lengths.includes(n.length) || (!wasCut && /^[189]/.test(n) && service.includes(n.length));
	let digits: string;
	if (s.startsWith("+") || s.startsWith("00")) digits = s.slice(s.startsWith("+") ? 1 : 2);
	else if (cc === "") return bad;
	else {
		const cutOff = trunk !== "" && s.startsWith(trunk) ? s.slice(trunk.length) : s;
		if (cutOff !== s && fits(cutOff, true)) digits = cc + cutOff;
		else if (s.startsWith(cc) && fits(s.slice(cc.length))) digits = s;
		else digits = cc + s;
	}
	if (cc !== "" && digits.startsWith(cc)) {
		let national = digits.slice(cc.length);
		// +972 (0)50… is a common way to write a number.
		const zero = trunk === "0" && national.startsWith("0");
		if (zero) national = national.slice(1);
		if (!fits(national, zero)) return bad;
		digits = cc + national;
	}
	return /^[1-9]\d{6,14}$/.test(digits) ? { ok: true, digits, tel: `+${digits}` } : bad;
}

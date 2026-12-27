// The list of branches with the business above them all, and one branch.

import { useRef } from "react";
import { TYPES } from "../../../core/src/generated/data.ts";
import { contextOf } from "../../../core/src/config.ts";
import { anyHours } from "../../../core/src/hours.ts";
import { tr } from "../../../core/src/i18n.ts";
import { addBranch, countries, ltr, swap } from "../../../core/src/owner.ts";
import { addressLine, type Branch, MAX, MAX_BRANCHES, mainIndex } from "../../../core/src/settings.ts";
import { slug } from "../../../core/src/text.ts";
import { zonesOf } from "../../../core/src/zones.ts";
import { Dates, Week } from "./hours.tsx";
import { useHub } from "./hub.ts";
import { Bare, branchName, ChannelRow, FormChoice, Orders, Phones } from "./pieces.tsx";
import { Btn, Card, cls, Field, Head, Icon, IconBtn, Link, Note, type Options, Section, Select } from "./ui.tsx";
import { lang, T } from "./words.ts";

export function Branches({ onOpen }: { onOpen(id: string): void }) {
	const hub = useHub();
	const { branches, business } = hub.draft;
	const main = branches[mainIndex(hub.draft)]!.id;
	const full = branches.length >= MAX_BRANCHES;
	const add = (name: string, from?: number) => {
		let id = "";
		hub.edit((s) => void (id = addBranch(s, name, from)));
		if (id) onOpen(id);
	};
	const move = (n: number, by: 1 | -1, id: string) => {
		hub.focus = by < 0 ? [`up.${id}`, `down.${id}`] : [`down.${id}`, `up.${id}`];
		hub.edit((s) => swap(s.branches, n, n + by));
	};
	return (
		<>
			<Head title={T("Branches")} lead={T("The order here is the order visitors see.")}>
				<Btn main icon="plus" off={full} onClick={() => add("")}>{T("Add branch")}</Btn>
			</Head>
			<Card>
				{branches.map((b, n) => {
					const name = branchName(hub.draft, b);
					return (
						<div key={b.id} className={cls("branch", b.hidden && "off")}>
							<span className="rpch-mv">
								<IconBtn name="up" label={T("Move %s up", name)} k={`up.${b.id}`} off={n === 0} onClick={() => move(n, -1, b.id)} />
								<IconBtn name="down" label={T("Move %s down", name)} k={`down.${b.id}`} off={n === branches.length - 1} onClick={() => move(n, 1, b.id)} />
							</span>
							<div className="rpch-who">
								<button type="button" className="rpch-name" onClick={() => onOpen(b.id)}>{name}</button>
								{b.id === main && <span className="rpch-pill rpch-info">{T("Main")}</span>}
								{b.hidden && <span className="rpch-pill">{T("Hidden")}</span>}
								<p dir="auto">{addressLine(b) || T("No address yet")}</p>
							</div>
							<span className="rpch-acts">
								<Link onClick={() => onOpen(b.id)}>{T("Edit")}</Link>
								<Link off={full} onClick={() => add(T("%s (copy)", name), n)}>{T("Duplicate")}</Link>
								{b.id !== main && <Link k={`hide.${b.id}`} onClick={() => hub.edit((s) => void (s.branches[n]!.hidden = !b.hidden))}>{b.hidden ? T("Show") : T("Hide")}</Link>}
							</span>
						</div>
					);
				})}
			</Card>
			<Section title={T("Your business")} help={T("Shared by all branches.")}>
				<Card grid>
					<Field path="business.name" label={T("Business name")} />
					<Select path="business.country" label={T("Country")} options={countries(lang, T("Choose a country"))} help={T("Used to read local phone numbers.")} />
					<Select path="business.clock" label={T("Clock")} options={[["auto", T("As usual in the country")], ["12", ltr("9:00 AM – 5:00 PM")], ["24", ltr("9:00 – 17:00")]]} />
					<Select path="business.weekStart" label={T("First day of the week")} options={[["auto", T("As usual in the country")], ...[0, 1, 6].map(weekday)]} />
					<Field path="business.logo" label={T("Logo")} placeholder="/logo.svg" help={T("The address of a picture, on your site or elsewhere.")} ltr full />
					{business.logo && hub.answer.config.logo && <img className="rpch-logo rpch-full" src={hub.answer.config.logo} alt="" width={48} height={48} />}
				</Card>
			</Section>
		</>
	);
}

// 4 January 2026 was a Sunday.
const weekday = (n: number) => [String(n), new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + n)))] as const;

/** Where a branch's clock is, or a question when its country has several. */
function Zone({ n, b, zones }: { n: number; b: Branch; zones: string[] }) {
	const options: Options = [
		...(b.tz === "UTC" ? [["UTC", T("Choose the time zone")] as const] : zones.includes(b.tz) ? [] : [[b.tz, b.tz.replaceAll("_", " ")] as const]),
		...zones.map((zone) => [zone, zone.replaceAll("_", " ")] as const),
	];
	if (options.length < 2) return null;
	return <Select path={`branches.${n}.tz`} label={T("Time zone")} options={options} help={T("“Open now” follows this clock, not the visitor’s.")} />;
}

/** What search engines are told about this branch. */
function Known({ b }: { b: Branch }) {
	if (!addressLine(b)) return <Note warn><b>{T("No address yet")}</b>{T("Google asks for an address, so this branch is left out of the structured data until you add one.")}</Note>;
	const parts = [
		[T("name"), true],
		[T("address"), true],
		[T("phone"), b.phones[0]?.number],
		[T("email"), b.email],
		[T("map location"), b.lat && b.lng],
		[T("opening hours"), anyHours(b.hours)],
		[T("special dates"), b.special.length],
	] as const;
	return <p><span className="rpch-pill rpch-ok">{T("Included")}</span> {parts.filter(([, there]) => there).map(([name]) => name).join(", ")}</p>;
}

export function BranchEditor({ n, onBack }: { n: number; onBack(): void }) {
	const hub = useHub();
	const named = useRef(false);
	const b = hub.draft.branches[n]!;
	const main = mainIndex(hub.draft) === n;
	const at = `branches.${n}`;
	const zones = zonesOf(contextOf(hub.draft, b).country);
	const icons: Options = [["note", T("Note")], ["parking", T("Parking")], ["door", T("Entrance")], ["check", T("Check mark")]];
	const remove = () => {
		if (!window.confirm(T("Delete %s? This cannot be undone after you save.", branchName(hub.draft, b)))) return;
		onBack();
		hub.edit((s) => void s.branches.splice(n, 1));
	};
	return (
		<>
			<Link onClick={onBack}><Icon name="back" flip />{T("All branches")}</Link>
			<Head title={branchName(hub.draft, b)}>{!main && <Link danger onClick={remove}>{T("Delete branch")}</Link>}</Head>

			<Section title={T("Details")}>
				<Card grid>
					<Field path={`${at}.name`} label={T("Branch name")} placeholder={main ? hub.draft.business.name : ""}
						onType={() => void (named.current = true)}
						onBlur={() => {
							// A name for links comes from the first name the branch gets, and stays.
							if (named.current && b.slug === b.id && slug(b.name)) hub.edit((s) => void (s.branches[n]!.slug = slug(b.name)));
							named.current = false;
						}} />
					<Field path={`${at}.slug`} label={T("Name in links")} help={ltr(`#contact-hub-branch-${slug(b.slug)}`)} ltr />
					<Field path={`${at}.street`} label={T("Street and number")} full />
					<Field path={`${at}.city`} label={T("City")} />
					<Field path={`${at}.postal`} label={T("Postal code")} ltr />
					<Field path={`${at}.region`} label={T("Region or state")} />
					<Select path={`${at}.country`} label={T("Country")} options={countries(lang, T("Same as the business"))} />
					<Field path={`${at}.lat`} label={T("Latitude")} placeholder="41.8781" ltr help={T("In Google Maps, right-click the place, copy both numbers and paste them here.")}
						onType={(value) => {
							const both = /^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/.exec(value);
							if (both) hub.edit((s) => void Object.assign(s.branches[n]!, { lat: both[1], lng: both[2] }));
							return both !== null;
						}} />
					<Field path={`${at}.lng`} label={T("Longitude")} placeholder="-87.6298" ltr help={T("Used for directions and “Nearest to me”.")} />
					<Zone n={n} b={b} zones={zones} />
					{!main && (
						<div className="rpch-f"><span>{T("Main branch")}</span><Btn small onClick={() => {
							hub.focus = ["title"];
							hub.edit((s) => {
								s.business.mainBranch = b.id;
								s.branches[n]!.hidden = false;
							});
						}}>{T("Make this the main branch")}</Btn></div>
					)}
				</Card>
			</Section>

			<Section title={T("Contact")}>
				<Card>
					<Phones n={n} />
					{(["whatsapp", "email", "sms"] as const).map((id) => <ChannelRow key={id} id={id} path={`${at}.${id}`} value={b[id]} />)}
					<div className="rpch-pad"><Field path={`${at}.message`} label={T("WhatsApp message to start with")} placeholder={hub.draft.business.message} help={T("Leave empty to use the message of the business.")} /></div>
				</Card>
			</Section>

			<Section title={T("Opening hours")} help={T("Set one day, then copy it to the others.")}>
				{b.tz === "UTC" && zones.length > 0 && <Note warn>{T("Choose the time zone of this branch: “Open now” follows its clock.")}</Note>}
				<Week n={n} />
			</Section>
			<Section title={T("Holidays and special dates")} help={T("These replace the weekly hours on that date.")}><Dates n={n} /></Section>

			<Section title={T("Good to know")} help={T("Parking, entrance, kosher certificate and so on.")}>
				<Card>
					{b.notes.map((note, k) => (
						<div key={k} className="rpch-line">
							<Select path={`${at}.notes.${k}.icon`} label={T("Icon")} options={icons} hideLabel />
							<div className="rpch-grow"><Bare path={`${at}.notes.${k}.text`} label={T("Note")} value={note.text} onType={(value) => hub.edit((s) => void (s.branches[n]!.notes[k]!.text = value))} /></div>
							<IconBtn name="close" label={T("Remove")} onClick={() => hub.edit((s) => void s.branches[n]!.notes.splice(k, 1))} />
						</div>
					))}
					{b.notes.length < MAX.notes && (
						<div className="rpch-more"><Btn small icon="plus" k="add.note" onClick={() => {
							hub.focus = [`${at}.notes.${b.notes.length}.text`];
							hub.edit((s) => void s.branches[n]!.notes.push({ icon: "note", text: "" }));
						}}>{T("Add a note")}</Btn></div>
					)}
				</Card>
			</Section>

			<Section title={T("Ordering and booking")}><Orders n={n} /></Section>
			<Section title={T("Form and page")}>
				<Card grid>
					<FormChoice at={at} form={b.form} first={[["", T("Same as the business")], ["none", T("No form here")]]} />
					<Field path={`${at}.page`} label={T("This branch’s page")} placeholder="/locations/chicago" help={T("The branch’s page gets its details as structured data for search engines.")} ltr />
				</Card>
			</Section>
			<Section title={T("What search engines and assistants can read")} help={T("The same details visitors see, in a form that is clear to machines too.")}>
				<Card pad>
					<Select path={`${at}.type`} label={T("Kind of business")} options={Object.entries(TYPES).map(([id, name]) => [id, tr(lang, name)])} />
					<Known b={b} />
				</Card>
			</Section>
		</>
	);
}

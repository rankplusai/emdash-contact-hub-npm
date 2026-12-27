// Pieces of more than one screen: a channel's row, the main buttons, the form,
// the credit.

import type { ReactNode } from "react";
import { channel, idsOf } from "../../../core/src/channels.ts";
import { channelName, example, swap, verdict } from "../../../core/src/owner.ts";
import { type Branch, MAX, type Settings } from "../../../core/src/settings.ts";
import { useHub, write } from "./hub.ts";
import { Adder, Btn, Card, cls, Field, Help, Hidden, Icon, IconBtn, type Options, Select, Test } from "./ui.tsx";
import { lang, T } from "./words.ts";

export const branchName = (s: Settings, b: Branch): string => b.name || b.city || (b.id === s.business.mainBranch && s.business.name) || T("New branch");

/** Channels, and the form, are drawn by their own id unless they name another icon. */
export const iconOf = (id: string): string => channel(id)?.icon ?? id;

/** A text field without a label of its own on screen. */
export function Bare({ path, label, value, placeholder, onType }: { path: string; label: string; value: string; placeholder?: string; onType(value: string): void }) {
	return <label className="rpch-i"><Hidden>{label}</Hidden><input type="text" dir="auto" data-k={path} value={value} placeholder={placeholder} onChange={(e) => onType(e.target.value)} /></label>;
}

/** A channel: paste, checked while typing, Test. */
export function ChannelRow({ id, path, value, name, onType, onRemove }: { id: string; path: string; value: string; name?: ReactNode; onType?(value: string): void; onRemove?(): void }) {
	const hub = useHub();
	const r = hub.answer.checks[path];
	const title = channelName(lang, id);
	const said = `fb-${path}`;
	return (
		<div className="rpch-ch">
			<Icon name={iconOf(id)} />
			{name ?? <b>{title}</b>}
			<label className="rpch-i">
				<Hidden>{title}</Hidden>
				<input type="text" dir="ltr" data-k={path} value={value} placeholder={example(lang, id)} aria-invalid={r && !r.ok ? true : undefined} aria-describedby={said} onChange={(e) => {
					const typed = e.target.value;
					if (onType) onType(typed);
					else hub.edit((s) => write(s, path, typed));
				}} />
			</label>
			<span className="rpch-do">
				<Test url={r?.ok ? r.url : undefined} name={title} />
				{onRemove && <IconBtn name="close" label={T("Remove")} onClick={onRemove} />}
			</span>
			<p id={said} className={cls("fb", r && (r.ok ? "good" : "bad"))} aria-live="polite">{r && verdict(lang, id, r)}</p>
		</div>
	);
}

/** A branch's phones: the first is always there to be filled in. */
export function Phones({ n }: { n: number }) {
	const hub = useHub();
	const { phones } = hub.draft.branches[n]!;
	const at = `branches.${n}.phones.`;
	const set = (k: number, key: "number" | "label", value: string) =>
		hub.edit((s) => {
			const list = s.branches[n]!.phones;
			(list[k] ??= { number: "", label: "" })[key] = value;
		});
	return (
		<>
			{(phones.length ? phones : [{ number: "", label: "" }]).map((phone, k) => (
				<ChannelRow
					key={k}
					id="phone"
					path={`${at}${k}.number`}
					value={phone.number}
					onType={(value) => set(k, "number", value)}
					{...(k > 0 && {
						name: <Bare path={`${at}${k}.label`} label={T("Name of this number")} placeholder={T("Reservations")} value={phone.label} onType={(value) => set(k, "label", value)} />,
						onRemove: () => hub.edit((s) => void s.branches[n]!.phones.splice(k, 1)),
					})}
				/>
			))}
			{phones[0]?.number && phones.length < MAX.phones && (
				<div className="rpch-more">
					<Btn small icon="plus" k="add.phone" onClick={() => {
						hub.focus = [`${at}${phones.length}.label`];
						hub.edit((s) => void s.branches[n]!.phones.push({ number: "", label: "" }));
					}}>{T("Add another phone")}</Btn>
				</div>
			)}
		</>
	);
}

export function Orders({ n }: { n: number }) {
	const hub = useHub();
	const { order } = hub.draft.branches[n]!;
	const at = `branches.${n}.order.`;
	const custom = (id: string) => channel(id)?.custom === true;
	const free = order.length < MAX.order ? idsOf("order").filter((id) => custom(id) || !order.some((o) => o.ch === id)) : [];
	return (
		<Card>
			{order.map((o, k) => (
				<ChannelRow
					key={k}
					id={o.ch}
					path={`${at}${k}.url`}
					value={o.url}
					name={custom(o.ch) ? <Bare path={`${at}${k}.label`} label={T("Button text")} placeholder={T("Button text")} value={o.label} onType={(value) => hub.edit((s) => void (s.branches[n]!.order[k]!.label = value))} /> : undefined}
					onRemove={() => hub.edit((s) => void s.branches[n]!.order.splice(k, 1))}
				/>
			))}
			{free.length > 0 && <Adder k="add.order" label={T("Add a service…")} options={free.map((id) => [id, channelName(lang, id)])} onAdd={(ch) => {
				hub.focus = [`${at}${order.length}.url`];
				hub.edit((s) => void s.branches[n]!.order.push({ ch, url: "", label: custom(ch) ? T("Order here") : "" }));
			}} />}
		</Card>
	);
}

/** Up to four, in the order visitors see. */
export function MainButtons() {
	const hub = useHub();
	const { main } = hub.draft;
	const nameOf = (id: string) => (id === "form" ? T("Send a message (form)") : channelName(lang, id));
	const all = [...idsOf("contact"), ...idsOf("navigate"), ...idsOf("order"), "form"];
	const move = (k: number, by: 1 | -1, id: string) => {
		hub.focus = by < 0 ? [`earlier.${id}`, `later.${id}`] : [`later.${id}`, `earlier.${id}`];
		hub.edit((s) => swap(s.main, k, k + by));
	};
	return (
		<Card>
			{main.map((id, k) => {
				const name = nameOf(id);
				return (
					<div key={id} className="rpch-line">
						<Icon name={iconOf(id)} />
						<span className="rpch-grow">{name}</span>
						<IconBtn name="up" label={T("Move %s earlier", name)} k={`earlier.${id}`} off={k === 0} onClick={() => move(k, -1, id)} />
						<IconBtn name="down" label={T("Move %s later", name)} k={`later.${id}`} off={k === main.length - 1} onClick={() => move(k, 1, id)} />
						<IconBtn name="close" label={T("Remove %s", name)} onClick={() => hub.edit((s) => void s.main.splice(k, 1))} />
					</div>
				);
			})}
			{main.length < MAX.main && <Adder k="add.main" label={T("Add a main button…")} options={all.filter((id) => !main.includes(id)).map((id) => [id, nameOf(id)])} onAdd={(id) => hub.edit((s) => void s.main.push(id))} />}
		</Card>
	);
}

/** Which form the panel opens: `at` is "business" or one branch. */
export function FormChoice({ at, form, first }: { at: string; form: string; first: Options }) {
	return (
		<>
			<Select path={`${at}.form`} label={T("Form")} options={[...first, ["link", T("A link to my contact page")], ["site", T("The form marked in my layout")]]} help={form === "site" ? T("Setup shows how to mark a form in your layout.") : undefined} />
			{form === "link" && <Field path={`${at}.formUrl`} label={T("Address of the page with the form")} placeholder="/contact" ltr />}
		</>
	);
}

export function Credit() {
	const hub = useHub();
	const one = (value: boolean, label: string) => (
		<label className="rpch-check"><input type="radio" name="rpch-credit" data-k={`credit=${value}`} checked={hub.draft.credit === value} onChange={() => hub.edit((s) => void (s.credit = value))} />{label}</label>
	);
	return (
		<div className="rpch-card rpch-pad" role="radiogroup" aria-labelledby="rpch-credit">
			<b id="rpch-credit">{T("Show “Powered by Rank+” at the bottom of the panel?")}</b>
			<Help>{T("It is a small text link to our site. The plugin works the same either way.")}</Help>
			{one(true, T("Yes, show it"))}
			{one(false, T("No, leave it out"))}
		</div>
	);
}

// Fields and small pieces. A field knows its place in the draft ("business.name"),
// which is also its data-k, by which the keyboard finds it after a change.

import { type ReactNode, useId, useState } from "react";
import { read, useHub, write } from "./hub.ts";
import { verdict } from "../../../core/src/owner.ts";
import { lang, T } from "./words.ts";

export const cls = (...names: (string | false | undefined)[]): string => names.filter(Boolean).map((name) => `rpch-${name}`).join(" ");

export function Icon({ name, flip }: { name: string; flip?: boolean }) {
	return <svg className={cls("ic", flip && "flip")} viewBox="0 0 24 24" aria-hidden="true"><use href={`#rpch-i-${name}`} /></svg>;
}

interface Press {
	onClick(): void;
	k?: string;
	off?: boolean;
	aria?: string;
}
export function Btn({ onClick, k, off, aria, main, small, icon, children }: Press & { main?: boolean; small?: boolean; icon?: string; children: ReactNode }) {
	return <button type="button" className={cls("btn", main && "pri", small && "sm")} onClick={onClick} data-k={k} disabled={off} aria-label={aria}>{icon && <Icon name={icon} />}{children}</button>;
}
export function Link({ onClick, k, off, aria, danger, open, children }: Press & { danger?: boolean; open?: boolean; children: ReactNode }) {
	return <button type="button" className={cls("link", danger && "del")} onClick={onClick} data-k={k} disabled={off} aria-label={aria} aria-expanded={open}>{children}</button>;
}
export function IconBtn({ onClick, k, off, name, label }: Press & { name: string; label: string }) {
	return <button type="button" className="rpch-ib" onClick={onClick} data-k={k} disabled={off} aria-label={label} title={label}><Icon name={name} /></button>;
}
/** A link that can be tried, once there is one. */
export function Test({ url, name }: { url?: string; name: string }) {
	return <a className={cls("btn", "sm")} href={url || undefined} role={url ? undefined : "link"} aria-disabled={!url || undefined} target="_blank" rel="noopener" aria-label={`${T("Test")}: ${name}`}>{T("Test")}</a>;
}

export const Hidden = ({ children }: { children: ReactNode }) => <span className="rpch-sr">{children}</span>;
export const Card = ({ children, pad, grid }: { children: ReactNode; pad?: boolean; grid?: boolean }) => <div className={cls("card", pad || grid ? "pad" : "rows", grid && "grid")}>{children}</div>;
export const Help = ({ children }: { children: ReactNode }) => <p className="rpch-help">{children}</p>;
export function Section({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
	return <section className="rpch-sec"><h3>{title}</h3>{help && <Help>{help}</Help>}{children}</section>;
}
export function Head({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
	return <div className="rpch-head"><div><h2 tabIndex={-1} data-k="title">{title}</h2>{lead && <p className="rpch-lead">{lead}</p>}</div>{children}</div>;
}
export function Note({ warn, children }: { warn?: boolean; children: ReactNode }) {
	return <div className={cls("note", warn && "warn")}><Icon name={warn ? "warn" : "info"} /><div>{children}</div></div>;
}

/** What is wrong with an address, once the server has seen it. */
export function useWrong(path: string): string {
	const r = useHub().answer.checks[path];
	return r && !r.ok ? verdict(lang, "", r) : "";
}

interface FieldProps {
	path: string;
	label: string;
	help?: string;
	placeholder?: string;
	/** Numbers and addresses run from left to right in every language. */
	ltr?: boolean;
	full?: boolean;
	area?: boolean;
	onType?(value: string): boolean | void;
	onBlur?(): void;
}
export function Field({ path, label, help, placeholder, ltr, full, area, onType, onBlur }: FieldProps) {
	const hub = useHub();
	const id = useId();
	const wrong = useWrong(path);
	const Tag = area ? "textarea" : "input";
	return (
		<label className={cls("f", full && "full")}>
			<span>{label}</span>
			<Tag
				{...(!area && { type: "text" })}
				data-k={path}
				dir={ltr ? "ltr" : "auto"}
				value={String(read(hub.draft, path) ?? "")}
				placeholder={placeholder}
				aria-invalid={wrong ? true : undefined}
				aria-describedby={wrong || help ? id : undefined}
				onChange={(e) => {
					const { value } = e.target;
					if (!onType?.(value)) hub.edit((s) => write(s, path, value));
				}}
				onBlur={onBlur}
			/>
			{(wrong || help) && <small id={id} className={cls("help", !!wrong && "bad")}>{wrong || help}</small>}
		</label>
	);
}

/** A list, one item in a line. The lines stay as they were typed until the owner moves on. */
export function Lines({ path, label, placeholder, split }: { path: string; label: string; placeholder?: string; split: RegExp }) {
	const hub = useHub();
	const [typed, setTyped] = useState<string | null>(null);
	return (
		<label className="rpch-f">
			<span>{label}</span>
			<textarea
				dir="ltr"
				data-k={path}
				placeholder={placeholder}
				value={typed ?? (read(hub.draft, path) as string[]).join("\n")}
				onChange={(e) => {
					const { value } = e.target;
					setTyped(value);
					hub.edit((s) => write(s, path, value.split(split).map((line) => line.trim()).filter(Boolean)));
				}}
				onBlur={() => setTyped(null)}
			/>
		</label>
	);
}

/** [value, label] or a group: [label, options] */
export type Options = readonly (readonly [string, string])[];
type Groups = readonly { label: string; options: Options }[];
export const Choices = ({ list }: { list: Options }) => list.map(([value, label]) => <option key={value} value={value}>{label}</option>);

export function Select({ path, label, options = [], groups = [], help, hideLabel }: { path: string; label: string; options?: Options; groups?: Groups; help?: string; hideLabel?: boolean }) {
	const hub = useHub();
	const id = useId();
	return (
		<label className="rpch-f">
			<span className={hideLabel ? "rpch-sr" : undefined}>{label}</span>
			<select data-k={path} value={String(read(hub.draft, path) ?? "")} aria-describedby={help && id} onChange={(e) => {
				const { value } = e.target;
				hub.edit((s) => write(s, path, value));
			}}>
				<Choices list={options} />
				{groups.map((group) => <optgroup key={group.label} label={group.label}><Choices list={group.options} /></optgroup>)}
			</select>
			{help && <small id={id} className="rpch-help">{help}</small>}
		</label>
	);
}

/** A list and a button to add from it: arrow keys change a closed list, so choosing alone adds nothing. */
export function Adder({ k, label, options, onAdd }: { k: string; label: string; options: Options; onAdd(value: string): void }) {
	const [chosen, setChosen] = useState("");
	const add = () => {
		setChosen("");
		onAdd(chosen);
	};
	return (
		<div className="rpch-more rpch-pick">
			<select data-k={k} aria-label={label} value={chosen} onChange={(e) => setChosen(e.target.value)}>
				<option value="">{label}</option>
				<Choices list={options} />
			</select>
			<IconBtn name="plus" label={label} off={!chosen} onClick={add} />
		</div>
	);
}

export function Switch({ on, label, k, onChange }: { on: boolean; label: string; k: string; onChange(on: boolean): void }) {
	return <span className="rpch-sw"><input type="checkbox" role="switch" data-k={k} checked={on} aria-label={label} onChange={(e) => onChange(e.target.checked)} /><i /></span>;
}
export function Toggle({ path, title, help }: { path: string; title: string; help: string }) {
	const hub = useHub();
	return <div className="rpch-tog"><div><b>{title}</b><Help>{help}</Help></div><Switch k={path} on={read(hub.draft, path) === true} label={title} onChange={(on) => hub.edit((s) => write(s, path, on))} /></div>;
}

/** A few choices side by side; a third value is an icon. */
export function Seg({ path, label, options, hideLabel, help }: { path: string; label: string; options: readonly (readonly [string, string, string?])[]; hideLabel?: boolean; help?: string }) {
	const hub = useHub();
	return (
		<div className="rpch-f">
			<span className={hideLabel ? "rpch-sr" : undefined}>{label}</span>
			<div className="rpch-seg" role="group" aria-label={label}>
				{options.map(([value, name, icon]) => (
					<button key={value} type="button" data-k={`${path}=${value}`} aria-pressed={read(hub.draft, path) === value} aria-label={icon ? name : undefined} title={icon ? name : undefined} onClick={() => hub.edit((s) => write(s, path, value))}>
						{icon ? <Icon name={icon} /> : name}
					</button>
				))}
			</div>
			{help && <small className="rpch-help">{help}</small>}
		</div>
	);
}

export function Copy({ text }: { text: string }) {
	const [done, setDone] = useState(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// No clipboard without https.
			const area = document.createElement("textarea");
			area.value = text;
			document.body.append(area);
			area.select();
			document.execCommand("copy");
			area.remove();
		}
		setDone(true);
		setTimeout(() => setDone(false), 2000);
	};
	return <Btn small icon={done ? "tick" : "copy"} aria={`${T("Copy")}: ${text}`} onClick={copy}>{T("Copy")}</Btn>;
}

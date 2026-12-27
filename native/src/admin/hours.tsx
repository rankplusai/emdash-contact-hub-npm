// Opening hours: the week, and the days that differ from it.

import { useState } from "react";
import { clockOf } from "../../../core/src/config.ts";
import { type Range, time } from "../../../core/src/hours.ts";
import { dayNames } from "../../../core/src/i18n.ts";
import { MAX, type Settings } from "../../../core/src/settings.ts";
import { read, useHub, write } from "./hub.ts";
import { Btn, Card, cls, Help, IconBtn, Link, Switch } from "./ui.tsx";
import { lang, T } from "./words.ts";

/** As many as are stored for one day. */
const MOST = 6;
const DAY: Range[] = [["09:00", "17:00"]];
const ROUND: Range[] = [["00:00", "24:00"]];

const minutes = (clock: string): number => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
const clock = (n: number): string => [Math.floor(n / 60), n % 60].map((part) => String(part).padStart(2, "0")).join(":");
const roundTheClock = (list: readonly Range[]): boolean => list.length === 1 && list[0]!.join() === "00:00,24:00";
/** The next opening of a day: two hours after the last closing, where there is room. */
function another(list: readonly Range[]): Range {
	const last = minutes(list.at(-1)![1]);
	return last < 1200 ? [clock(last + 120), clock(last + 300)] : ["18:00", "22:00"];
}

/** Typed as people write it, "730"; read when they move on. What is no time goes back to what it was. */
function Time({ k, label, value, onTime }: { k: string; label: string; value: string; onTime(value: string): void }) {
	const [typed, setTyped] = useState<string | null>(null);
	const read = () => {
		const now = typed === null ? "" : time(typed);
		setTyped(null);
		if (now && now !== value) onTime(now);
	};
	return <input type="text" dir="ltr" inputMode="numeric" data-k={k} aria-label={label} value={typed ?? value} onChange={(e) => setTyped(e.target.value)} onBlur={read} onKeyDown={(e) => e.key === "Enter" && read()} />;
}

function Ranges({ path, k, day }: { path: string; k: string; day: string }) {
	const of = (label: string) => (day ? `${label} (${day})` : label);
	const hub = useHub();
	const list = read(hub.draft, path) as Range[];
	const change = (edit: (list: Range[]) => void) => hub.edit((s) => edit(read(s, path) as Range[]));
	return list.map(([from, to], n) => (
		<span key={n} className="rpch-rg">
			<Time k={`${k}.${n}.0`} label={of(T("Opens at"))} value={from} onTime={(v) => change((now) => void (now[n]![0] = v))} />
			–
			<Time k={`${k}.${n}.1`} label={of(T("Closes at"))} value={to} onTime={(v) => change((now) => void (now[n]![1] = v))} />
			{to !== "24:00" && minutes(to) <= minutes(from) && <small className="rpch-help">{T("next day")}</small>}
			{list.length > 1 && <IconBtn name="close" label={of(T("Remove these hours"))} onClick={() => change((now) => void now.splice(n, 1))} />}
		</span>
	));
}

export function Week({ n }: { n: number }) {
	const hub = useHub();
	const [copy, setCopy] = useState<{ from: number; to: number[] } | null>(null);
	const { hours } = hub.draft.branches[n]!;
	const names = dayNames(lang);
	const first = clockOf(hub.draft, lang).weekStart;
	const week = Array.from({ length: 7 }, (_, k) => (first + k) % 7);
	const set = (days: number[], list: Range[]) =>
		hub.edit((s) => {
			for (const day of days) s.branches[n]!.hours[day] = structuredClone(list);
		});
	return (
		<>
			<Card>
				{week.map((day) => {
					const list = hours[day]!;
					const copying = copy?.from === day ? copy : null;
					return (
						<div key={day} className="rpch-day">
							<Switch k={`open.${day}`} on={list.length > 0} label={T("Open on %s", names[day]!)} onChange={(on) => set([day], on ? DAY : [])} />
							<b>{names[day]}</b>
							<div className="rpch-ranges">
								{!list.length && <Help>{T("Closed")}</Help>}
								{roundTheClock(list) && <><span>{T("Open 24 hours")}</span><Link k={`round.${day}`} onClick={() => set([day], DAY)}>{T("Set hours")}</Link></>}
								{list.length > 0 && !roundTheClock(list) && (
									<>
										<Ranges path={`branches.${n}.hours.${day}`} k={`hours.${day}`} day={names[day]!} />
										{list.length < MOST && <Link k={`more.${day}`} onClick={() => set([day], [...list, another(list)])}>{T("Add hours")}</Link>}
										<Link k={`round.${day}`} onClick={() => set([day], ROUND)}>{T("24 hours")}</Link>
									</>
								)}
							</div>
							<Link k={`copy.${day}`} open={copying !== null} aria={`${T("Copy to…")} (${names[day]})`} onClick={() => setCopy(copying ? null : { from: day, to: [] })}>{T("Copy to…")}</Link>
							{copying && (
								<div className="rpch-copy">
									<b>{T("Use the same hours on")}</b>
									{week.filter((other) => other !== day).map((other) => {
										const on = copying.to.includes(other);
										return <button key={other} type="button" className="rpch-chip" aria-pressed={on} onClick={() => setCopy({ from: day, to: on ? copying.to.filter((x) => x !== other) : [...copying.to, other] })}>{names[other]}</button>;
									})}
									<Btn main small off={!copying.to.length} onClick={() => {
										hub.focus = [`copy.${day}`];
										setCopy(null);
										set(copying.to, list);
									}}>{T("Copy hours")}</Btn>
								</div>
							)}
						</div>
					);
				})}
			</Card>
			<Help>{T("Type 7, 730 or 07:30. A closing time earlier than the opening time means the next day.")}</Help>
		</>
	);
}

export function Dates({ n }: { n: number }) {
	const hub = useHub();
	const list = hub.draft.branches[n]!.special;
	const at = `branches.${n}.special`;
	const change = (edit: (list: Settings["branches"][number]["special"]) => void) => hub.edit((s) => edit(s.branches[n]!.special));
	return (
		<Card>
			{list.map((one, k) => {
				const field = (key: "date" | "to" | "label", label: string, more: object) => (
					<label className="rpch-f"><span>{label}</span><input data-k={`${at}.${k}.${key}`} value={one[key]} onChange={(e) => {
						const { value } = e.target;
						hub.edit((s) => write(s, `${at}.${k}.${key}`, value));
					}} {...more} /></label>
				);
				return (
					<div key={k} className="rpch-date">
						{field("date", T("Date"), { type: "date" })}
						{field("to", T("Until (optional)"), { type: "date", min: one.date || undefined })}
						{field("label", T("Name"), { type: "text", dir: "auto", placeholder: T("Holiday") })}
						<IconBtn name="close" label={T("Remove date")} onClick={() => change((now) => void now.splice(k, 1))} />
						<div className="rpch-ranges">
							{one.ranges.length ? <Ranges path={`${at}.${k}.ranges`} k={`special.${k}`} day={one.date} /> : <span className={cls("pill")}>{T("Closed")}</span>}
							<Link k={`dayoff.${k}`} onClick={() => change((now) => void (now[k]!.ranges = one.ranges.length ? [] : [["09:00", "13:00"]]))}>{one.ranges.length ? T("Set as closed") : T("Set hours")}</Link>
						</div>
					</div>
				);
			})}
			{list.length < MAX.special && (
				<div className="rpch-more">
					<Btn small icon="plus" k="add.date" onClick={() => {
						hub.focus = [`${at}.${list.length}.date`];
						change((now) => void now.push({ date: "", to: "", label: "", ranges: [] }));
					}}>{T("Add a date")}</Btn>
				</div>
			)}
		</Card>
	);
}

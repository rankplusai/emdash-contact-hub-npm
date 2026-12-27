// The settings screen: EmDash's admin loads this module and draws the page it
// exports. One page with tabs, so that the draft stays while the owner moves
// from one to the next.

import { useEffect, useRef, useState } from "react";
import { CATALOG } from "../../../core/src/generated/catalog.native.ts";
import { SPRITE } from "../../../core/src/generated/sprite.ts";
import { setCatalog } from "../../../core/src/i18n.ts";
import { mainIndex, visible } from "../../../core/src/settings.ts";
import { BranchEditor, Branches } from "./branches.tsx";
import { type Hub, HubProvider, useNewHub } from "./hub.ts";
import { Preview } from "./preview.tsx";
import { Channels, Design, Open, Setup } from "./screens.tsx";
import { STYLE } from "./style.ts";
import { Btn } from "./ui.tsx";
import { lang, readLang, rtl, T } from "./words.ts";

setCatalog(CATALOG);

const TABS = ["branches", "channels", "open", "design", "setup"] as const;
type Tab = (typeof TABS)[number];

/** Asks before a link of the admin takes the owner away from unsaved work. */
function useLeaving(hub: Hub, box: { current: HTMLElement | null }): void {
	useEffect(() => {
		const ask = (event: MouseEvent) => {
			const link = event.target instanceof Element && event.target.closest("a[href]");
			if (!link || !hub.dirty || hub.leaving || box.current?.contains(link)) return;
			if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || link.getAttribute("target") === "_blank") return;
			if (window.confirm(T("Your changes are not saved. Leave without them?"))) {
				hub.leaving = true;
				return;
			}
			event.preventDefault();
			event.stopPropagation();
		};
		const close = (event: BeforeUnloadEvent) => {
			if (hub.dirty && !hub.leaving) event.preventDefault();
		};
		// Before the admin's own router hears of it.
		document.addEventListener("click", ask, true);
		window.addEventListener("beforeunload", close);
		return () => {
			document.removeEventListener("click", ask, true);
			window.removeEventListener("beforeunload", close);
		};
	}, [hub, box]);
}

function Problem({ hub }: { hub: Hub }) {
	switch (hub.problem) {
		case "":
			return null;
		case "changed":
			return (
				<div className="rpch-problem" role="alert">
					<span>{T("Someone else saved these settings since you opened them. Load what is stored and make your changes again.")}</span>
					<Btn small onClick={hub.load}>{T("Load what is stored")}</Btn>
				</div>
			);
		case "long":
			return <div className="rpch-problem" role="alert">{T("That is more than can be stored. Shorten some texts or remove a branch.")}</div>;
		default:
			return <div className="rpch-problem" role="alert">{T("That did not work. Check your connection and try again.")}</div>;
	}
}

function status(hub: Hub): string {
	if (hub.busy) return T("Saving…");
	if (hub.dirty) return T("Changes not saved yet");
	return hub.saved && hub.draft.enabled ? T("Saved. The changes are on your site.") : T("Everything is saved");
}

function Page() {
	readLang();
	const hub = useNewHub();
	const box = useRef<HTMLDivElement>(null);
	const [tab, setTab] = useState<Tab>("branches");
	/** The branch being edited, and the one the channels are shown for. */
	const [editing, setEditing] = useState<string | null>(null);
	const [picked, setPicked] = useState("");
	const [previewing, setPreviewing] = useState(false);
	useLeaving(hub, box);

	// After a change that moved or removed what had the keyboard.
	useEffect(() => {
		if (!hub.focus.length || !box.current) return;
		const all = [...box.current.querySelectorAll<HTMLElement & { disabled?: boolean }>("[data-k]")];
		const next = hub.focus.map((k) => all.find((el) => el.dataset.k === k && !el.disabled)).find(Boolean);
		hub.focus = [];
		next?.focus();
	});

	const shell = (content: React.ReactNode) => (
		<HubProvider value={hub}>
			<div
				ref={box}
				className="rpch-app"
				dir={rtl() ? "rtl" : "ltr"}
				lang={lang}
				onKeyDown={(event) => {
					if (!(event.metaKey || event.ctrlKey) || event.key !== "s") return;
					event.preventDefault();
					// A time is read when its field is left.
					if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
					if (hub.dirty) void hub.save();
				}}
			>
				<style>{STYLE}</style>
				{content}
			</div>
		</HubProvider>
	);

	if (!hub.ready) {
		return shell(hub.problem ? <div className="rpch-wait"><Problem hub={hub} /><Btn onClick={hub.load}>{T("Try again")}</Btn></div> : <p className="rpch-wait" role="status">{T("Loading…")}</p>);
	}

	const { draft } = hub;
	const n = editing === null ? -1 : draft.branches.findIndex((b) => b.id === editing);
	const shown = Math.max(0, draft.branches.findIndex((b) => b.id === (picked || draft.business.mainBranch)));
	const go = (to: Tab, branch: string | null = null) => {
		setTab(to);
		setEditing(branch);
		if (branch) {
			setPicked(branch);
			hub.focus = ["title"];
		}
	};
	const names: Record<Tab, string> = { branches: T("Branches"), channels: T("Channels"), open: T("Ways to open"), design: T("Design"), setup: T("Setup") };
	const inView = n >= 0 ? draft.branches[n]!.id : tab === "channels" ? draft.branches[shown]!.id : tab === "branches" && visible(draft).length > 1 ? null : draft.branches[mainIndex(draft)]!.id;

	return shell(
		<>
			<div className="rpch-sprite" hidden dangerouslySetInnerHTML={{ __html: SPRITE }} />
			<nav className="rpch-tabs" aria-label="Contact Hub">
				{TABS.map((id) => <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>{names[id]}</button>)}
			</nav>
			{!draft.enabled && (
				<div className="rpch-off-now">
					<b>{T("Visitors do not see the contact hub yet.")}</b>
					<Btn main small off={hub.busy} onClick={() => hub.save((s) => void (s.enabled = true))}>{T("Show it on my site")}</Btn>
				</div>
			)}
			<div className={previewing ? "rpch-cols rpch-previewing" : "rpch-cols"}>
				<div className="rpch-main">
					<div className="rpch-col">
						{tab === "branches" && (n >= 0 ? <BranchEditor key={editing} n={n} onBack={() => {
							hub.focus = ["title"];
							go("branches");
						}} /> : <Branches onOpen={(id) => go("branches", id)} />)}
						{tab === "channels" && <Channels n={shown} onPick={setPicked} />}
						{tab === "open" && <Open />}
						{tab === "design" && <Design />}
						{tab === "setup" && <Setup />}
					</div>
					<div className="rpch-bar">
						<Problem hub={hub} />
						<div className="rpch-save">
							<span role="status">{status(hub)}</span>
							<span className="rpch-swap"><Btn small onClick={() => setPreviewing(!previewing)}>{previewing ? T("Close") : T("Preview")}</Btn></span>
							<Btn main off={!hub.dirty || hub.busy} onClick={() => hub.save()}>{T("Save")}</Btn>
						</div>
					</div>
				</div>
				{/* Where the button is what is being set, the panel stays closed. */}
				<Preview show={tab !== "open" && tab !== "design"} branch={inView} />
			</div>
		</>,
	);
}

/** For EmDash: the pages of this plugin by their path. */
export const pages = { "/contact-hub": Page };

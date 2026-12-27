// The screens beside the branches: channels, ways to open, design, setup.

import type { ReactNode } from "react";
import { idsOf } from "../../../core/src/channels.ts";
import { PLUGIN_VERSION } from "../../../core/src/version.ts";
import { channelName, ltr } from "../../../core/src/owner.ts";
import { type Branch, visible } from "../../../core/src/settings.ts";
import { type Hub, useHub } from "./hub.ts";
import { branchName, ChannelRow, Credit, FormChoice, iconOf, MainButtons, Orders, Phones } from "./pieces.tsx";
import { Btn, Card, Choices, Copy, Field, Head, Help, Hidden, Icon, Lines, Note, Section, Seg, Switch, Test, Toggle } from "./ui.tsx";
import { lang, T } from "./words.ts";

export function Channels({ n, onPick }: { n: number; onPick(id: string): void }) {
	const hub = useHub();
	const { branches, business, maps } = hub.draft;
	const b = branches[n]!;
	return (
		<>
			<Head title={T("Channels")} lead={T("Paste a link or a number. We check it as you type.")}>
				{branches.length > 1 && (
					<label className="rpch-f"><span>{T("Branch")}</span>
						<select data-k="branch" value={b.id} onChange={(e) => onPick(e.target.value)}><Choices list={branches.map((one): [string, string] => [one.id, branchName(hub.draft, one)])} /></select>
					</label>
				)}
			</Head>
			<Section title={T("Main buttons")} help={T("Up to four large buttons at the top. While you are closed, WhatsApp or the form moves ahead of the phone.")}><MainButtons /></Section>
			<Section title={T("Talk to you")}>
				<Card>
					<Phones n={n} />
					{idsOf("contact").filter((id) => id !== "phone").map((id) => {
						if (id === "telegram" || id === "messenger") return <ChannelRow key={id} id={id} path={`business.${id}`} value={business[id]} />;
						return <ChannelRow key={id} id={id} path={`branches.${n}.${id}`} value={b[id as "whatsapp" | "sms" | "email"]} />;
					})}
					<div className="rpch-pad"><Field path="business.message" label={T("WhatsApp message to start with")} help={T("Visitors can change it before sending.")} /></div>
				</Card>
			</Section>
			<Section title={T("Contact form")} help={T("The form keeps sending as it does now.")}>
				<Card grid><FormChoice at="business" form={business.form} first={[["", T("No form")]]} /></Card>
			</Section>
			<Section title={T("Directions")} help={T("Built from the branch address. Nothing to paste.")}>
				<Card>
					{idsOf("navigate").map((id) => {
						const name = channelName(lang, id);
						return <div key={id} className="rpch-line"><Icon name={iconOf(id)} /><span className="rpch-grow">{name}</span><Test url={hub.answer.maps[n]?.[id]} name={name} /><Switch k={`maps.${id}`} on={maps[id] === true} label={name} onChange={(on) => hub.edit((s) => void (s.maps[id] = on))} /></div>;
					})}
				</Card>
			</Section>
			<Section title={T("Ordering and booking")}><Orders n={n} /></Section>
			<Section title={T("Social profiles")} help={T("Shared by all branches.")}>
				<Card>{idsOf("social").map((id) => <ChannelRow key={id} id={id} path={`business.social.${id}`} value={business.social[id] ?? ""} />)}</Card>
			</Section>
			<Section title={T("Other official profiles")} help={T("One address per line. Visitors do not see these; they tell search engines that the profiles are yours.")}>
				<Card pad><Lines path="business.profiles" label={T("Other official profiles")} split={/\s+/} /></Card>
			</Section>
		</>
	);
}

/** Links to put anywhere, each with "Copy". */
function Anchors({ list }: { list: [string, string][] }) {
	return <Card>{list.map(([link, what]) => <div key={link} className="rpch-an"><code dir="ltr">{link}</code><span dir="auto">{what}</span><Copy text={link} /></div>)}</Card>;
}

export function Open() {
	const hub = useHub();
	const { open } = hub.draft;
	const branches = visible(hub.draft).filter((b) => b.slug);
	const ofBranch = (b: Branch): [string, string] => [`#contact-hub-branch-${b.slug}`, branchName(hub.draft, b)];
	const many = branches.length > 1;
	return (
		<>
			<Head title={T("Ways to open")} lead={T("Use one or all of them. Each works on its own.")} />
			<Card>
				<Toggle path="open.fabDesktop" title={T("Floating button on computers")} help={T("Stays in the corner of every page.")} />
				<Toggle path="open.fabMobile" title={T("Floating button on phones")} help={T("Has its own height setting.")} />
				<Toggle path="open.anchors" title={T("Links and menu items")} help={T("Any link to #contact-hub opens the panel, with or without the floating button.")} />
			</Card>
			<Section title={T("Links you can use anywhere")} help={T("Put one of these in a menu, a button or an image. Add it to the end of a page address for ads, emails and QR codes.")}>
				<Anchors list={[
					["#contact-hub", T("The whole panel")],
					["#contact-hub-hours", T("Opening hours")],
					["#contact-hub-order", T("Ordering and booking")],
					["#contact-hub-navigate", T("Directions")],
					["#contact-hub-form", T("The contact form")],
					["#contact-hub-social", T("Social profiles")],
					...(many ? [["#contact-hub-branches", T("The list of branches")] as [string, string]] : []),
				]} />
			</Section>
			{many && <Section title={T("Straight to one branch")} help={T("Add -hours, -order, -navigate or -form to open that part, for example %s", ltr(`${ofBranch(branches[0]!)[0]}-hours`))}><Anchors list={branches.map(ofBranch)} /></Section>}
			<Section title={T("Pages with the floating button")} help={T("Links keep working on every page.")}>
				<Card pad>
					<Seg path="open.rule" label={T("Pages with the floating button")} hideLabel options={[["all", T("All pages")], ["only", T("Only on some")], ["except", T("All except some")]]} />
					{open.rule !== "all" && <Lines path="open.pages" label={T("Addresses of these pages, one per line")} placeholder={"/menu\n/blog/*"} split={/\n/} />}
				</Card>
			</Section>
		</>
	);
}

const COLORS = ["#1a66e8", "#0b7a4b", "#5b2245", "#c2410c", "#ffd84d", "#16181d"];

function Range({ path, value, label }: { path: "bottomDesktop" | "bottomMobile"; value: number; label: string }) {
	const hub = useHub();
	return (
		<label className="rpch-f"><span>{label}: <bdi>{value} px</bdi></span>
			<input type="range" min={8} max={240} step={4} data-k={`design.${path}`} value={value} onChange={(e) => {
				const now = Number(e.target.value);
				hub.edit((s) => void (s.design[path] = now));
			}} />
		</label>
	);
}

export function Design() {
	const hub = useHub();
	const { design } = hub.draft;
	const { white, darker } = hub.answer.color;
	const paint = (color: string) => hub.edit((s) => void (s.design.color = color));
	return (
		<>
			<Head title={T("Design")} lead={T("The panel uses your site’s own font.")} />
			<Card pad>
				<div className="rpch-f"><span>{T("Color")}</span>
					<div className="rpch-colors">
						{COLORS.map((color) => <button key={color} type="button" data-k={`color=${color}`} style={{ background: color }} aria-pressed={color === design.color} aria-label={color} onClick={() => paint(color)} />)}
						<label><Hidden>{T("Your own color")}</Hidden><input type="color" data-k="design.color" value={design.color} onChange={(e) => paint(e.target.value)} /></label>
					</div>
					<Help>{white ? T("White text reads well on this color.") : T("This color is light, so we use dark text on it.")}{darker && ` ${T("Links on white use a darker shade of it.")}`}</Help>
				</div>
			</Card>
			<Section title={T("Floating button")}>
				<Card grid>
					<Seg path="design.shape" label={T("Shape")} options={[["pill", T("With text")], ["circle", T("Circle")], ["square", T("Square")]]} />
					<Seg path="design.icon" label={T("Icon")} options={[["chat", T("Chat"), "chat"], ["phone", T("Phone"), "phone"], ["pin", T("Pin"), "pin"], ["shop", T("Store"), "shop"]]} />
					<Field path="design.label" label={T("Text")} placeholder={T("Contact us")} help={design.shape === "pill" ? T("Without text the button is a circle.") : T("Read aloud by screen readers in this shape.")} />
					<Seg path="design.size" label={T("Size")} options={[["s", T("Small")], ["m", T("Medium")], ["l", T("Large")]]} />
					<div className="rpch-full"><Seg path="design.side" label={T("Side")} options={[["auto", T("Automatic")], ["left", T("Left")], ["right", T("Right")]]} help={T("Automatic keeps it away from the accessibility button, else on the right.")} /></div>
					<Range path="bottomDesktop" value={design.bottomDesktop} label={T("Distance from the bottom, computers")} />
					<Range path="bottomMobile" value={design.bottomMobile} label={T("Distance from the bottom, phones")} />
				</Card>
			</Section>
			<Section title={T("Light or dark")} help={T("Automatic follows each visitor’s device.")}>
				<Seg path="design.theme" label={T("Light or dark")} hideLabel options={[["light", T("Light")], ["dark", T("Dark")], ["auto", T("Automatic")]]} />
			</Section>
			<Section title={T("Credit")}><Credit /></Section>
		</>
	);
}

/** Code to put in the layout. */
function Code({ text }: { text: string }) {
	return <div className="rpch-code"><pre dir="ltr">{text}</pre><Copy text={text} /></div>;
}

const LAYOUT = `import { EmDashBodyEnd, EmDashBodyStart, EmDashHead } from "emdash/ui";`;
const MARKED = `<div data-contact-hub-form hidden>\n  <!-- ${"your form"} -->\n</div>`;
const NAME = "Contact+ - Contact Hub By Rank+";

function Shown({ hub }: { hub: Hub }): ReactNode {
	const { enabled } = hub.draft;
	return (
		<Card pad>
			<p><b>{enabled ? T("The contact hub is on your site.") : T("Visitors do not see the contact hub yet.")}</b></p>
			{enabled ? <Btn off={hub.busy} onClick={() => hub.save((s) => void (s.enabled = false))}>{T("Hide it from my site")}</Btn> : null}
		</Card>
	);
}

export function Setup() {
	const hub = useHub();
	const when = hub.seen !== null && Math.abs(hub.seen) < 8.64e15 && new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(hub.seen);
	return (
		<>
			<Head title={T("Setup")} />
			<Shown hub={hub} />
			<Section title={T("Your site’s layout")} help={T("The contact hub reaches your pages through three components of EmDash. Your layout needs them once.")}>
				<Note warn={!when}>{when ? T("Your pages last asked for the contact hub: %s", when) : T("Your pages have not asked for the contact hub yet. Open your site once, then come back here.")}</Note>
				<Code text={LAYOUT} />
			</Section>
			<Section title={T("Your own form in the panel")} help={T("To show your own form in the panel, put it in the layout inside this element. It stays hidden until the panel opens it.")}>
				<Code text={MARKED} />
				<Help>{T("Then choose “The form marked in my layout” under Channels, Contact form. The form keeps sending as it does now.")}</Help>
			</Section>
			<p className="rpch-by"><bdi dir="ltr">{NAME} {PLUGIN_VERSION}</bdi> <a href={`https://www.rankplus.io/${lang === "he" ? "" : "en/"}`} target="_blank" rel="noopener">www.rankplus.io<Hidden> {T("(opens in a new tab)")}</Hidden></a></p>
		</>
	);
}

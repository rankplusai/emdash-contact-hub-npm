/**
 * Carries the panel on an EmDash page: puts its frame, icons and colours in
 * place, brings the owner's form into it, and keeps it through Astro's page
 * swaps. The panel itself is the WordPress plugin's core.js and hub.js.
 *
 * core/scripts/build-bundle.mjs puts this file in one function with FRAME and
 * SPRITE, two pieces of markup made at build time, after those two scripts.
 *
 * What arrives over the network reaches the page as text, attributes or a
 * stylesheet the server made from a checked colour; never as HTML or code.
 *
 * window.RPCHEmdash.start(answer, get) and back(event) are what snippets pasted
 * into sites' layouts call, whatever version they came from: never change what
 * they take.
 */
const LANGS = ['en', 'he', 'ar', 'ru', 'de'];
const FORM = '[data-contact-hub-form][hidden]';
const EVERY = 1000;

/** The last start(): its get(), the version, and the live settings by language. */
let source = null;
/** The live settings in use, or null while the plugin is off. */
let live = null;
/** The token of the draft on the page, or ''. */
let preview = '';
/** The settings the panel was last given, before the page had its say. */
let given = null;
let hub = null;
let root = null;
let sprite = null;
let styles = [];

const element = (html) => {
	const box = document.createElement('template');
	box.innerHTML = html;
	return box.content.firstElementChild;
};
const isObject = (value) => typeof value === 'object' && value !== null;
const isConfig = (cfg) => isObject(cfg) && Array.isArray(cfg.branches) && cfg.branches.length > 0
	&& cfg.branches.every((b) => isObject(b) && Array.isArray(b.main) && Array.isArray(b.more))
	&& ['open', 'where', 'design', 't'].every((key) => isObject(cfg[key])) && Array.isArray(cfg.where.pages);

// === What only the page can tell ===

const plain = (path) => {
	try { path = decodeURI(path); } catch { /* As it came. */ }
	return path.replace(/\/+$/, '');
};

/** Whether this page has the button. "/blog/*" is /blog and everything below it. */
function hasButton({ rule, pages }) {
	const here = plain(location.pathname);
	const listed = pages.some((page) => {
		if (!page.endsWith('/*')) return plain(page) === here;
		const top = plain(page.slice(0, -1));
		return here === top || here.startsWith(top + '/');
	});
	return rule === 'only' ? listed : rule !== 'except' || !listed;
}

/** The side of the accessibility button, or ''. */
function a11ySide() {
	const widget = document.getElementById('rpwa-widget');
	return !widget ? '' : widget.classList.contains('rpwa-pos-right') ? 'right' : 'left';
}

function forThisPage(cfg) {
	const button = hasButton(cfg.where);
	// hub.js takes whole addresses only, and https only: see the click below.
	const whole = (item) => (/^\//.test(item.url) ? { ...item, url: 'https://' + location.host + item.url } : item);
	return {
		...cfg,
		a11y: a11ySide(),
		open: { ...cfg.open, fabDesktop: button && cfg.open.fabDesktop, fabMobile: button && cfg.open.fabMobile },
		branches: cfg.branches.map((b) => ({ ...b, main: b.main.map(whole), more: b.more.map(whole) }))
	};
}

// === The owner's form ===

let slot = null;
let form = null;
/** Stands where the form was. */
let place = null;

/**
 * The form's own nodes move into the panel, so what the site attached to them
 * still works. Only a hidden one: a form that visitors see stays where it is.
 */
function takeForm() {
	slot = slot || element('<div class="rpch-formslot" data-rpch-form="site" hidden></div>');
	form = document.querySelector(FORM);
	if (!form) {
		slot.remove();
		return;
	}
	root.querySelector('.rpch-body').append(slot);
	place = document.createComment('');
	form.before(place);
	slot.append(form);
	form.hidden = false;
}

function returnForm() {
	if (!form) return;
	form.hidden = true;
	place.replaceWith(form);
	form = null;
}

// === The panel ===

const watcher = new MutationObserver(() => {
	if (given && hub && a11ySide() !== hub.c.a11y) hub.set(forThisPage(given));
});

function putInPlace(cfg) {
	if (!root) {
		const style = document.getElementById('rpch-style');
		const colors = document.createElement('style');
		colors.id = 'rpch-colors';
		if (style) colors.nonce = style.nonce;
		styles = style ? [style, colors] : [colors];
		sprite = element(SPRITE);
		// The npm package prints the frame with the branches in it as text.
		root = document.querySelector('rpch-hub');
		if (!root) {
			root = element('<rpch-hub id="rpch-root" class="rpch">' + FRAME + '</rpch-hub>');
			root.dir = cfg.dir;
			root.lang = cfg.lang;
		}
		root.addEventListener('click', ownPages, true);
	}
	styles.forEach((style) => { if (!style.isConnected) document.head.append(style); });
	document.querySelectorAll('rpch-hub').forEach((other) => { if (other !== root) other.remove(); });
	if (!sprite.isConnected) document.body.append(sprite);
	if (!root.isConnected) document.body.append(root);
	takeForm();
	watcher.disconnect();
	watcher.observe(document.body, { childList: true });
}

/** A link to a page of this site opens in the same tab, by the way the site is reached. */
function ownPages(event) {
	const link = event.target.closest && event.target.closest('a[data-rpch-link]');
	if (!link || link.host !== location.host) return;
	link.protocol = location.protocol;
	link.removeAttribute('target');
}

function show(cfg) {
	given = cfg;
	if (!root || !root.isConnected) putInPlace(cfg);
	styles[styles.length - 1].textContent = typeof cfg.css === 'string' ? cfg.css : '';
	if (hub) {
		hub.set(forThisPage(cfg));
		return;
	}
	noteEntry();
	hub = new window.RPCH.Hub(root, forThisPage(cfg));
	hub.sig = Math.floor(Date.now() / 6e4);
	keepNotes('open');
	keepNotes('close');
}

function hide() {
	given = null;
	if (!root) return;
	if (hub && hub.s.open) hub.finish();
	returnForm();
	root.remove();
}

// === The browser's history, beside Astro's router ===

// The panel adds an entry of its own, so that the back button closes it. The
// router keeps its place in the page's entries and would load the page again
// for a move between two entries that are the same page to it.

/** The router's number for the entry the visitor is on, and whether the panel made that entry. */
let entry;
let ours = false;
const indexOf = (state) => (isObject(state) ? state.index : undefined);
function noteEntry() {
	entry = indexOf(history.state);
	ours = isObject(history.state) && !!history.state.rpch;
}

/** Puts the router's notes back on an entry the panel wrote over. */
function keepNotes(name) {
	const act = hub[name];
	hub[name] = function () {
		const before = history.state;
		const result = act.apply(hub, arguments);
		if (isObject(before) && before.index !== undefined && indexOf(history.state) === undefined) {
			const notes = { ...before, ...history.state };
			if (name === 'close') delete notes.rpch;
			history.replaceState(notes, '');
		}
		noteEntry();
		return result;
	};
}

let heard;
/**
 * The back or forward button, from the loader. A browser calls the window's own
 * listeners in the order they came, whatever "capture" says, and the router is
 * listening long before this file is here; the loader is there before it.
 */
function back(event) {
	// Both packages' loaders may be on the page.
	if (event === heard) return;
	heard = event;
	const was = entry;
	const left = ours;
	noteEntry();
	// Other scripts add entries of their own; only a move to or from the panel's is answered here.
	if (!hub || entry === undefined || entry !== was || !(left || ours) || !document.querySelector('meta[name="astro-view-transitions-enabled"]')) return;
	event.stopImmediatePropagation();
	if (hub.s.open && !history.state.rpch) hub.finish();
}

// === Languages ===

/** The page's language, by the same rule as pickLang() in i18n.ts. */
function pageLang() {
	const lang = document.documentElement.lang.split(/[-_]/)[0].trim().toLowerCase();
	return LANGS.includes(lang) ? lang : 'en';
}

/** Until another language comes, and when none does, the panel stays as it is. */
async function followLanguage() {
	const from = source;
	const lang = pageLang();
	if (!live || preview || live.lang === lang) return;
	if (!from.cfgs[lang]) {
		if (from.asking[lang]) return;
		from.asking[lang] = true;
		const answer = await from.get('config?lang=' + lang).catch(() => null);
		from.asking[lang] = false;
		if (source !== from || !isObject(answer) || answer.v !== from.v || answer.enabled !== true || !isConfig(answer.cfg)) return;
		from.cfgs[lang] = answer.cfg;
		// The page may be in yet another language by now.
		if (pageLang() !== lang) return followLanguage();
	}
	live = from.cfgs[lang];
	if (!preview) show(live);
}

// === The owner's preview ===

const tokenHere = () => (/^[0-9a-f]{64}$/.exec(new URLSearchParams(location.search).get('contact-hub-preview') || '') || [''])[0];

/** Shows the saved draft and every change to it, for as long as the site gives it. */
async function followDraft(token) {
	const from = source;
	let drawn = '';
	preview = token;
	while (source === from && preview === token) {
		// null: a lost connection, which may come back. A refusal (undefined) is final.
		const answer = document.hidden && drawn ? null : await from.get('draft?token=' + token + '&lang=' + pageLang()).catch(() => null);
		if (source !== from || preview !== token) return;
		if (answer !== null && !(isObject(answer) && isConfig(answer.cfg))) break;
		if (answer && JSON.stringify(answer.cfg) !== drawn) {
			drawn = JSON.stringify(answer.cfg);
			show(answer.cfg);
		}
		await new Promise((done) => setTimeout(done, EVERY));
	}
	if (source !== from || preview !== token) return;
	preview = '';
	showLive();
}

function showLive() {
	if (!live) {
		hide();
		return;
	}
	show(live);
	return followLanguage();
}

// === Starting, and Astro's page swaps ===

/** Nothing may reach the site's own scripts. */
const quietly = async (work) => {
	try { await work(); } catch { /* The page is as it was, or keeps the panel it had. */ }
};

const domReady = () => document.readyState !== 'loading' ? undefined
	: new Promise((done) => document.addEventListener('DOMContentLoaded', done, { once: true }));

/**
 * Called by the loader. `answer` is the config route's, for the language the
 * page had when it asked; `get(route)` promises another answer of the
 * plugin's, or undefined when the site refused. The last call wins.
 */
function start(answer, get) {
	return quietly(async () => {
		if (!isObject(answer) || typeof get !== 'function') return;
		const on = answer.enabled === true && isConfig(answer.cfg);
		const token = tokenHere();
		if (!on && !token) return;
		const mine = source = { get: async (route) => get(route), v: answer.v, cfgs: {}, asking: {} };
		live = on ? answer.cfg : null;
		if (on) mine.cfgs[live.lang] = live;
		await domReady();
		if (source !== mine) return;
		await (token ? followDraft(token) : showLive());
	});
}

document.addEventListener('astro:before-swap', () => quietly(() => {
	if (!given) return;
	if (hub && hub.s.open) hub.finish();
	returnForm();
}));

document.addEventListener('astro:after-swap', () => quietly(() => {
	noteEntry();
	if (preview && preview !== tokenHere()) {
		preview = '';
		given = live;
	}
	if (!given) {
		hide();
		return;
	}
	putInPlace(given);
	show(given);
	const target = given.open.anchors && window.RPCH.parseAnchor(location.hash, given.branches);
	if (target && !hub.s.open) hub.open(target, 'landing');
	return followLanguage();
}));

window.RPCHEmdash = { start, back };

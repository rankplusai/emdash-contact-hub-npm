// The small script on every public page. It asks this site's own plugin routes
// for the settings and the panel, and hands over to the panel's shell.
//
// Owners of the directory plugin paste it into their layout ONCE, and no later
// version of the plugin can change it there. So it holds only what can never
// change; every decision (languages, page swaps, the form, the preview) belongs
// to core/shell/shell.js, which is served by the plugin. What it relies on can
// never change either: the two routes and their answers, start(answer, get), back(event),
// the ids "rpch-style" and "__rpchLoader", and the name of the preview's query.
// A change here needs a new file in core/tests/released-snippets/.
//
// It runs once per plugin id, not once per page: a snippet left behind by an
// uninstalled package must not stop the other package's script. Object() makes
// the page's mark an object whatever it was.

const SCRIPT = String.raw`(async () => {
	// This tag's own nonce, if it has one, for what step 4 adds. It can be read only now.
	const nonce = document.currentScript && document.currentScript.nonce;
	const element = (tag) => {
		const made = document.createElement(tag);
		if (nonce && typeof nonce === "string") made.nonce = nonce;
		return made;
	};
	// 1. Once per plugin id.
	const id = "PLUGIN_ID";
	const ran = window.__rpchLoader = Object(window.__rpchLoader);
	if (ran[id]) return;
	ran[id] = 1;
	// The panel hears the back button before the site's router does.
	addEventListener("popstate", (event) => window.RPCHEmdash && window.RPCHEmdash.back(event));
	// 2. Asks this site only (same-origin: no <base> or redirect leads elsewhere), without cookies.
	const get = async (route) => {
		const response = await fetch("/_emdash/api/plugins/PLUGIN_ID/" + route, { credentials: "omit", mode: "same-origin" });
		return response.ok ? (await response.json()).data : undefined;
	};
	// 3. The settings, for the page's language. The owner's preview also works while the plugin is off.
	const answer = await get("config?lang=" + encodeURIComponent(document.documentElement.lang || ""));
	if (answer.enabled !== true && !/[?&]contact-hub-preview=/.test(location.search)) return;
	if (typeof answer.v !== "string" || !/^[\w.-]{1,40}$/.test(answer.v)) return;
	// 4. The panel's styles and script, unless they are here already.
	if (!window.RPCHEmdash) {
		const panel = await get("panel?v=" + answer.v);
		if (panel.v !== answer.v || typeof panel.css !== "string" || typeof panel.js !== "string") return;
		if (!document.getElementById("rpch-style")) {
			const style = element("style");
			style.id = "rpch-style";
			style.textContent = panel.css;
			document.head.appendChild(style);
		}
		const script = element("script");
		script.text = panel.js;
		document.head.appendChild(script).remove();
	}
	// 5. The panel does the rest.
	await window.RPCHEmdash.start(answer, get);
	// Any failure ends here, in silence; a malformed answer is a TypeError above.
})().catch(() => {});`;

/** Plain JavaScript, without a script tag. */
export function loaderScript(pluginId: string): string {
	// It goes into code: only an id of EmDash's own shape may. One installed from
	// the directory is "r_" and a hash, not the slug.
	if (!/^[a-z][a-z0-9_-]*$/.test(pluginId)) throw new Error("Contact Hub: invalid plugin id");
	return SCRIPT.replaceAll("PLUGIN_ID", pluginId);
}

/** The lines an Astro layout takes. */
export function loaderSnippet(pluginId: string): string {
	return `<script is:inline>\n// Contact+ - Contact Hub By Rank+\n${loaderScript(pluginId)}\n</script>`;
}

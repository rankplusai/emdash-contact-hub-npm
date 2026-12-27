import { definePlugin, PluginRouteError } from "emdash";
import type { PluginContext, PluginDescriptor, PluginRoute } from "emdash";

import { type Answer, answer } from "../../core/src/checks.ts";
import { frameHtml, branchText } from "../../core/src/frame.ts";
import { CATALOG } from "../../core/src/generated/catalog.native.ts";
import { CONFIG_CACHE, configRoute, type Host, liveSettings, PANEL_CACHE, panelRoute, SEEN_KEY } from "../../core/src/handlers.ts";
import { pickLang, setCatalog } from "../../core/src/i18n.ts";
import { loaderScript } from "../../core/src/loader.ts";
import { schemaFor } from "../../core/src/schema.ts";
import { load, save, TooBig } from "../../core/src/settings.ts";
import { PLUGIN_ID, PLUGIN_VERSION } from "../../core/src/version.ts";
import type { Answers, Saved } from "./api.ts";

setCatalog(CATALOG);

const PACKAGE = "@rankplus/emdash-contact-hub";
const PAGES = [{ path: "/contact-hub", label: "Contact Hub", icon: "address-book" }];

const hostOf = (ctx: PluginContext): Host => ({ settings: ctx.settings, kv: ctx.kv, siteName: ctx.site.name });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** What was sent, or an empty object. */
const sent = (v: unknown) => (isObject(v) ? v : {});

/** The settings screen's routes: for whoever may manage plugins. */
const OWNER: Pick<PluginRoute, "permission" | "methods"> = { permission: "plugins:manage", methods: ["POST"] };
const answerFor = (ctx: PluginContext & { input: unknown }, draft: unknown): Answer => answer(draft, pickLang(String(sent(ctx.input).lang ?? "")), ctx.site.name);

/** For `plugins` in the site's astro.config.mjs. */
export function contactHub(): PluginDescriptor {
	return {
		id: PLUGIN_ID,
		version: PLUGIN_VERSION,
		format: "native",
		entrypoint: PACKAGE,
		adminEntry: `${PACKAGE}/admin`,
		adminPages: PAGES,
		options: {},
	};
}

/** EmDash calls this by name when the site starts. */
export function createPlugin() {
	return definePlugin({
		id: PLUGIN_ID,
		displayName: "Contact+ - Contact Hub By Rank+",
		description: "Every way to reach a business in one panel, for one branch or many.",
		version: PLUGIN_VERSION,
		// For page:fragments, the only thing this plugin asks for.
		capabilities: ["hooks.page-fragments:register"],
		hooks: {
			// The loader needs no setting: it asks the config route whether the hub is
			// on. So a page that was cached while it was off shows it later too.
			"page:fragments": async ({ page }, ctx) => {
				if (page.path.startsWith("/_emdash/")) return null;
				const loader = { kind: "inline-script", placement: "body:end", code: loaderScript(PLUGIN_ID), key: PLUGIN_ID } as const;
				const host = hostOf(ctx);
				const s = await liveSettings(host).catch(() => null);
				if (!s?.enabled) return [loader];
				const lang = pickLang(page.locale);
				// The branches as real text, for whoever reads the page without running scripts.
				return [{ kind: "html", placement: "body:end", html: frameHtml(lang, branchText(s, lang, host.siteName)), key: `${PLUGIN_ID}-frame` }, loader];
			},
			// The branches for search engines. A page never fails because of it.
			"page:metadata": async ({ page }, ctx) => {
				try {
					const { origin } = new URL(page.url);
					const graph = schemaFor(await liveSettings(hostOf(ctx)), { origin, path: page.path, locale: page.locale, siteName: page.siteName ?? ctx.site.name });
					return graph && { kind: "jsonld", id: "rpch", graph: graph as Record<string, unknown> };
				} catch {
					return null;
				}
			},
		},
		routes: {
			// Public, because every visitor's page asks for them.
			config: {
				public: true,
				methods: ["GET"],
				request: { body: "none" },
				cacheControl: CONFIG_CACHE,
				handler: async (ctx) => configRoute(hostOf(ctx), ctx.request.url),
			},
			panel: {
				public: true,
				methods: ["GET"],
				request: { body: "none" },
				cacheControl: PANEL_CACHE,
				handler: async (ctx) => {
					try {
						return panelRoute(ctx.request.url);
					} catch {
						// A cached page of before an update: nothing the site's log should call an error.
						throw PluginRouteError.notFound();
					}
				},
			},
			load: {
				...OWNER,
				handler: async (ctx): Promise<Answers["load"]> => {
					const { settings, revision } = await load(ctx.settings);
					const seen = await ctx.kv.get<unknown>(SEEN_KEY).catch(() => null);
					return { settings, rev: revision, answer: answerFor(ctx, settings), seen: typeof seen === "number" ? seen : null };
				},
			},
			// Stores nothing.
			check: { ...OWNER, handler: async (ctx): Promise<Answer> => answerFor(ctx, sent(ctx.input).draft) },
			save: {
				...OWNER,
				handler: async (ctx): Promise<Saved> => {
					const { draft, rev = null } = sent(ctx.input);
					if (!isObject(draft) || (rev !== null && typeof rev !== "string")) return { saved: false, reason: "bad" };
					try {
						const result = await save(ctx.settings, rev, draft);
						return result.saved
							? { saved: true, settings: result.settings, rev: result.revision, answer: answerFor(ctx, result.settings) }
							: { saved: false, reason: "changed" };
					} catch (error) {
						if (error instanceof TooBig) return { saved: false, reason: "long" };
						throw error;
					}
				},
			},
		},
		admin: { entry: `${PACKAGE}/admin`, pages: PAGES },
	});
}

export default createPlugin;

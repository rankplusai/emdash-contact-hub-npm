// EmDash's own runtime with the plugin in it, as a site has it.
// @emdash-cms/plugin-test runs sandboxed plugins only.

import type { ResolvedPlugin } from "emdash";
import { createDialect } from "emdash/db/sqlite";
import { dispatchPluginApiRequest, EmDashRuntime } from "emdash/internal/plugin-test-runtime";
import { createPublicPageContext } from "emdash/page";

export const ADMIN = { id: "admin", email: "admin@example.com", name: null, role: 50, createdAt: "2026-01-01T00:00:00.000Z" };
export const EDITOR = { ...ADMIN, id: "editor", role: 40 };

export async function createHost(plugin: ResolvedPlugin, site: { name?: string; url?: string } = {}) {
	const runtime = await EmDashRuntime.create({
		// The name is the key of the database, so every host has its own.
		config: { database: { entrypoint: crypto.randomUUID(), type: "sqlite", config: { url: ":memory:" } } },
		plugins: [plugin],
		createDialect,
		createStorage: null,
		sandboxEnabled: false,
		sandboxedPluginEntries: [],
		createSandboxRunner: null,
		siteInfo: { name: "Example Site", url: "https://www.example.com", ...site },
	});

	/** A request, through the host's own route policy. */
	const request = (route: string, init: RequestInit = {}, user?: typeof ADMIN) =>
		dispatchPluginApiRequest({
			runtime,
			pluginId: plugin.id,
			path: `/${route.split("?")[0]}`,
			request: new Request(`https://www.example.com/_emdash/api/plugins/${plugin.id}/${route}`, init),
			user,
		});

	/** What the settings screen gets when it asks. */
	async function admin<T>(route: string, body: object = {}, user = ADMIN): Promise<T> {
		const response = await request(
			route,
			{ method: "POST", headers: { "Content-Type": "application/json", "X-EmDash-Request": "1" }, body: JSON.stringify(body) },
			user,
		);
		if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
		return ((await response.json()) as { data: T }).data;
	}

	const page = (path: string, locale?: string) => createPublicPageContext({ url: new URL(path, "https://www.example.com"), kind: "custom", locale });
	return {
		runtime,
		request,
		admin,
		/** What EmDash's three layout components would be given for a page. */
		fragments: (path: string, locale?: string) => runtime.collectPageFragments(page(path, locale)),
		metadata: (path: string, locale?: string) => runtime.collectPageMetadata(page(path, locale)),
		dispose: () => runtime.shutdown(),
	};
}

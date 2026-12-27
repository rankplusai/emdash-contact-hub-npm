/// <reference types="node" />

// The one place that knows where the WordPress plugin's files are: in a folder
// inside this workspace, next to it, or in a folder next to it.

import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const NAME = "contactplus-hub-by-rankplus";

/** The folder, seen from the folder that holds `core/`. */
export function findWordPressFiles(workspace: string): string {
	const top = resolve(workspace, "..");
	const beside = readdirSync(top, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => resolve(top, entry.name, NAME));
	const places = [resolve(workspace, NAME), resolve(top, NAME), ...beside];
	const found = places.find((place) => existsSync(place));
	if (!found) throw new Error(`No ${NAME}/ in ${workspace} or next to it`);
	return found;
}

export const WORDPRESS_FILES: string = findWordPressFiles(resolve(import.meta.dirname, "../.."));

// What the settings screen and the server say to each other. The screen's side
// imports only the types, so nothing of the server is in it.

import type { Answer } from "../../core/src/checks";
import type { Settings } from "../../core/src/settings";

export interface Loaded {
	settings: Settings;
	/** The stored revision; null before the first save. */
	rev: string | null;
	answer: Answer;
}

/** "changed": someone else saved since `rev`. "long": more than can be stored. "bad": no settings were sent. */
export type Saved = ({ saved: true } & Loaded) | { saved: false; reason: "changed" | "long" | "bad" };

export interface Requests {
	load: { lang: string };
	check: { lang: string; draft: Settings };
	save: { lang: string; draft: Settings; rev: string | null };
}
export interface Answers {
	/** `seen`: when the site's pages last asked for the hub. */
	load: Loaded & { seen: number | null };
	check: Answer;
	save: Saved;
}

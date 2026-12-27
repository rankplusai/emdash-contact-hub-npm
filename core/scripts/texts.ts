/// <reference types="node" />

// Which texts a source file asks for: T("…") on a screen, tr(lang, "…")
// elsewhere. A text that comes from a list is asked for with a name in place of
// the quotes, tr(lang, name); its list is added in build-strings.mjs.

const LITERAL = /"(?:[^"\\\n]|\\.)*"/y;

/** The English originals in one file's code, in order. */
export function findTexts(code: string, file: string): string[] {
	const found: string[] = [];
	for (const call of code.matchAll(/(?<![\w.$])(?:T\(\s*|tr\(\s*[\w.]+,\s*(?="))/g)) {
		LITERAL.lastIndex = call.index + call[0].length;
		const literal = LITERAL.exec(code)?.[0];
		if (!literal) {
			// Its own definition is no call.
			if (/(?:function|const)\s+$/.test(code.slice(0, call.index))) continue;
			throw new Error(`${file}: T() takes a text in double quotes: ${code.slice(call.index, call.index + 60)}`);
		}
		found.push(JSON.parse(literal));
	}
	return found;
}

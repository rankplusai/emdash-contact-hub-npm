// Colours that stay readable, whatever colour the owner picks: the WordPress
// plugin's RPCH_Colors.

const rgb = (hex: string): number[] => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

function mix(a: string, b: string, t: number): string {
	const y = rgb(b);
	return `#${rgb(a).map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string): number {
	const [r, g, b] = rgb(hex).map((n) => (n / 255 <= 0.03928 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
	const x = luminance(a);
	const y = luminance(b);
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The text colour for a background. */
export const onColor = (background: string): string => ["#ffffff", "#14181f"].find((t) => contrast(t, background) >= 4.5) ?? "#000000";

/** Moves a colour toward black or white until it reads on the surface. */
function readable(color: string, surface: string, ratio: number): string {
	const toward = luminance(surface) > 0.4 ? "#000000" : "#ffffff";
	for (let t = 0; t <= 1; t += 0.04) {
		const c = mix(color, toward, t);
		if (contrast(c, surface) >= ratio) return c;
	}
	return toward;
}

/** The custom properties hub.css reads, for one theme. */
function tokens(color: string, dark: boolean): Record<string, string> {
	const surface = dark ? "#17191e" : "#ffffff";
	const c = readable(color, surface, dark ? 3 : 1.25);
	const soft = mix(surface, c, dark ? 0.22 : 0.09);
	// The same text also sits on a tint of the button colour. Toward the text
	// colour looks better; where that costs too much contrast, away from it.
	const on = onColor(c);
	let tint = mix(c, on, 0.2);
	if (contrast(on, tint) < 4.5) tint = mix(c, on === "#ffffff" ? "#000000" : "#ffffff", 0.18);
	return {
		"--c": c,
		"--on": on,
		"--c-ink": readable(color, soft, 4.6),
		"--c-soft": soft,
		"--c-line": mix(surface, c, dark ? 0.45 : 0.24),
		"--on-soft": tint,
	};
}

/** `color` must be a checked #rrggbb: this becomes a stylesheet. */
export function colorCss(color: string): string {
	const rule = (dark: boolean) => Object.entries(tokens(color, dark)).map(([name, value]) => `${name}:${value};`).join("");
	return `.rpch{${rule(false)}}.rpch.is-dark{${rule(true)}}`;
}

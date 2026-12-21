/** WCAG AA contrast for normal text. */
const MIN_CONTRAST = 4.5;

type Rgb = [number, number, number];

const WHITE: Rgb = [255, 255, 255];
/** The dark text on a light accent: pure black, as one of white or black always reaches 4.5:1. */
const BLACK: Rgb = [0, 0, 0];

function parseHex(value: string): Rgb | null {
	const match = /^#?(?:([0-9a-f]{3})|([0-9a-f]{6})(?:[0-9a-f]{2})?)$/i.exec(value.trim());
	const digits = match?.[1] ?? match?.[2];
	if (!digits) return null;
	const full = digits.length === 3 ? [...digits].map((d) => d + d).join("") : digits;
	return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

/** WCAG relative luminance of an sRGB colour. */
function luminance(rgb: Rgb): number {
	const [r, g, b] = rgb.map((channel) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	}) as Rgb;
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two colours. */
export function contrast(a: Rgb, b: Rgb): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
	return (light + 0.05) / (dark + 0.05);
}

/** `amount` (0–1) of the way from `from` to `to`. */
const mix = (from: Rgb, to: Rgb, amount: number) =>
	from.map((channel, i) => channel + ((to[i] as number) - channel) * amount) as Rgb;

const toHex = (rgb: Rgb) =>
	`#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;

/** A design's accent as the page uses it; each colour is `#rrggbb`. */
export interface AccentTheme {
	/** The colour as chosen: the background of buttons and step numbers. */
	fill: string;
	/** A button's background on hover: a step further from its text colour. */
	fillHover: string;
	/** Text on the fill: white or black, whichever contrasts more. */
	onFill: string;
	/**
	 * Links, icons, focus rings and other accent text on the white page: the colour as chosen, or,
	 * when it is too light to read on white (under 4.5:1), the shade of it that just is.
	 */
	text: string;
	/** Hovered links: a little darker than `text`. */
	textHover: string;
	/** A light tint of the fill, behind tinted icons (which are in `text`). */
	soft: string;
}

/**
 * A design's accent colour from the CMS (`#rrggbb`; `#rgb` and an alpha byte are accepted, the alpha
 * is ignored) as the page's colours, or `null` without a valid one.
 */
export function accentTheme(value: string | null | undefined): AccentTheme | null {
	const fill = value ? parseHex(value) : null;
	if (!fill) return null;
	const whiteText = contrast(fill, WHITE) >= contrast(fill, BLACK);
	let text = fill;
	for (let amount = 0.01; contrast(text, WHITE) < MIN_CONTRAST && amount <= 1; amount += 0.01) {
		text = mix(fill, BLACK, amount);
	}
	return {
		fill: toHex(fill),
		fillHover: toHex(mix(fill, whiteText ? BLACK : WHITE, 0.15)),
		onFill: toHex(whiteText ? WHITE : BLACK),
		text: toHex(text),
		textHover: toHex(mix(text, BLACK, 0.2)),
		soft: toHex(mix(fill, WHITE, 0.9)),
	};
}

/** The page's CSS custom properties for an accent (they override the site's in `@theme`). */
export function accentVars(theme: AccentTheme): Record<string, string> {
	return {
		"--color-accent": theme.text,
		"--color-accent-strong": theme.textHover,
		"--color-accent-fill": theme.fill,
		"--color-accent-fill-strong": theme.fillHover,
		"--color-on-accent": theme.onFill,
		"--color-accent-soft": theme.soft,
	};
}

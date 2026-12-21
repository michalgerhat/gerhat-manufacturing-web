/** An XML namespace prefix, as in `<s:script>`. */
const PREFIX = "(?:[a-z_][\\w.-]*:)?";
/** The start of a tag, with or without a prefix. */
const TAG = `<${PREFIX}`;

/**
 * Why an uploaded SVG is refused, or `null` when it is a plain drawing. The website shows SVGs as
 * images (`<img>`), where scripts never run, but the file's own URL opens it as a document, where
 * they would. So anything that can run code or pull in other content is refused rather than
 * cleaned: the owner re-exports the icon without it. Entities are refused too, so nothing can be
 * hidden behind an encoding.
 */
export function svgProblem(text: string): string | null {
	// Whitespace and control characters can split `javascript:` (URLs ignore them).
	const squeezed = [...text.toLowerCase()].filter((c) => c.charCodeAt(0) > 32).join("");
	const checks: [boolean, string][] = [
		// A plain public DOCTYPE (older Illustrator exports) is harmless; one with declarations isn't.
		[/<!entity|<!doctype[^>]*\[/i.test(text), "entity declarations"],
		[/&#|&[a-z][a-z0-9]*;/i.test(text), "encoded characters (entities)"],
		// Tags may carry a namespace prefix (`<s:script xmlns:s="http://www.w3.org/2000/svg">`).
		[new RegExp(`${TAG}script\\b`, "i").test(text), "a script"],
		[
			new RegExp(`${TAG}(foreignobject|iframe|embed|object|html|body|link|meta|base)\\b`, "i").test(
				text,
			),
			"embedded HTML",
		],
		[/[\s:]on[a-z]+\s*=/i.test(text), "an event handler (on… attribute)"],
		[/(java|vb)script:|data:text\/html/.test(squeezed), "a script link"],
		// CSS escapes (`@im\70ort`, `https\3a //`) would hide links from the checks around this one;
		// they work in styles and in attributes alike, and plain drawings never need them.
		[text.includes("\\"), "a backslash (CSS escape)"],
		[
			/@import|url\(\s*['"]?\s*(https?:|\/\/)/i.test(text) ||
				// A quoted address in CSS needs no `url(`: `image-set("https://…")`.
				cssOf(text).some((css) => /['"(]\s*(https?:|\/\/)/i.test(css)),
			"a link to an outside file in its styles",
		],
		[/[\s:]href\s*=\s*['"]\s*(https?:|\/\/)/i.test(text), "a link to an outside file"],
	];
	const found = checks.find(([failed]) => failed);
	if (found) return found[1];
	return /<svg\b/i.test(text) ? null : "no <svg> element";
}

/** The CSS in an SVG: its style elements and style attributes. */
function cssOf(text: string): string[] {
	const elements = [
		...text.matchAll(new RegExp(`${TAG}style\\b[^>]*>([\\s\\S]*?)</${PREFIX}style>`, "gi")),
	];
	const attributes = [...text.matchAll(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi)];
	return [...elements, ...attributes].map((match) => match[1]);
}

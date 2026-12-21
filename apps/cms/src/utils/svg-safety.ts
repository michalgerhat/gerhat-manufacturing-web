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
		[/<script\b/i.test(text), "a script"],
		[
			/<(foreignobject|iframe|embed|object|html|body|link|meta|base)\b/i.test(text),
			"embedded HTML",
		],
		[/\son[a-z]+\s*=/i.test(text), "an event handler (on… attribute)"],
		[/(java|vb)script:|data:text\/html/.test(squeezed), "a script link"],
		[
			/@import|url\(\s*['"]?\s*(https?:|\/\/)/i.test(text),
			"a link to an outside file in its styles",
		],
		[/[\s:]href\s*=\s*['"]\s*(https?:|\/\/)/i.test(text), "a link to an outside file"],
	];
	const found = checks.find(([failed]) => failed);
	if (found) return found[1];
	return /<svg\b/i.test(text) ? null : "no <svg> element";
}

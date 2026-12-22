import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isExternalHref, Markdown, MarkdownSiteContext } from "./markdown";

const render = (source: string, headingLevel?: 1 | 2 | 3) =>
	renderToStaticMarkup(<Markdown headingLevel={headingLevel}>{source}</Markdown>);

describe("Markdown", () => {
	it("renders paragraphs, emphasis, lists and GFM tables", () => {
		const html = render("Hi **bold** *it*\n\n- a\n- b\n\n| A | B |\n|---|---|\n| 1 | 2 |");
		expect(html).toContain("<strong>bold</strong>");
		expect(html).toContain("<em>it</em>");
		expect(html).toContain("<li>a</li>");
		expect(html).toContain('<div class="overflow-x-auto"><table>');
	});

	it("drops raw HTML instead of rendering it", () => {
		const html = render('Text <script>alert(1)</script> <img src=x onerror="alert(1)">');
		expect(html).not.toContain("<script");
		expect(html).not.toContain("onerror");
	});

	it("removes javascript: links", () => {
		const html = render("[click](javascript:alert(1))");
		expect(html).not.toContain("javascript:");
	});

	it("opens links to other sites in a new tab and keeps the site's own links plain", () => {
		const onSite = (source: string) =>
			renderToStaticMarkup(
				<MarkdownSiteContext value={{ origin: "https://gerhat.cz", locale: "cs" }}>
					<Markdown>{source}</Markdown>
				</MarkdownSiteContext>,
			);
		expect(onSite("[x](https://example.com)")).toContain(
			'<a href="https://example.com" target="_blank" rel="noopener noreferrer">',
		);
		expect(onSite("[x](https://example.com)")).toContain(
			'<span class="sr-only"> (otevře se v nové kartě)</span></a>',
		);
		expect(onSite("[x](https://gerhat.cz/en/about)")).toContain(
			'<a href="https://gerhat.cz/en/about">x</a>',
		);
		expect(onSite("[x](/en/about)")).toContain('<a href="/en/about">');
		expect(onSite("[x](#step)")).toContain('<a href="#step">');
	});

	it("tells another site's hostname from the site's own", () => {
		const origin = "https://gerhat.cz";
		expect(isExternalHref("https://www.printables.com/model/1", origin)).toBe(true);
		expect(isExternalHref("http://cms.gerhat.cz/x", origin)).toBe(true);
		expect(isExternalHref("https://gerhat.cz/cs", origin)).toBe(false);
		expect(isExternalHref("https://www.gerhat.cz/cs", origin)).toBe(false);
		expect(isExternalHref("/en/about", origin)).toBe(false);
		expect(isExternalHref("mailto:a@b.cz", origin)).toBe(false);
		expect(isExternalHref(undefined, origin)).toBe(false);
		// Without the origin (Storybook, tests) every absolute link is another site's.
		expect(isExternalHref("https://gerhat.cz/cs", null)).toBe(true);
	});

	it("starts headings one level below the section heading", () => {
		const html = render("# One\n\n## Two\n\n### Three", 2);
		expect(html).toContain("<h3>One</h3>");
		expect(html).toContain("<h3>Two</h3>");
		expect(html).toContain("<h4>Three</h4>");
		expect(render("## Two", 1)).toContain("<h2>Two</h2>");
	});
});

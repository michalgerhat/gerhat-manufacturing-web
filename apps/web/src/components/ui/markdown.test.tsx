import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "./markdown";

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

	it("marks external links noopener and keeps relative links plain", () => {
		expect(render("[x](https://example.com)")).toContain(
			'href="https://example.com" rel="noopener noreferrer"',
		);
		expect(render("[x](/en/about)")).toContain('<a href="/en/about">');
	});

	it("starts headings one level below the section heading", () => {
		const html = render("# One\n\n## Two\n\n### Three", 2);
		expect(html).toContain("<h3>One</h3>");
		expect(html).toContain("<h3>Two</h3>");
		expect(html).toContain("<h4>Three</h4>");
		expect(render("## Two", 1)).toContain("<h2>Two</h2>");
	});
});

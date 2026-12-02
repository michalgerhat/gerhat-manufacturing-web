import { describe, expect, it } from "vitest";
import { robotsTxt, sitemapXml } from "./sitemap";

describe("sitemapXml", () => {
	it("lists each language version with every version and x-default as alternates", () => {
		const xml = sitemapXml("https://example.com", [
			{
				en: { path: "/en/design/x", lastmod: "2026-01-02T00:00:00.000Z" },
				cs: { path: "/cs/design/x", lastmod: null },
			},
		]);
		const alternates =
			'<xhtml:link rel="alternate" hreflang="en" href="https://example.com/en/design/x"/>' +
			'<xhtml:link rel="alternate" hreflang="cs" href="https://example.com/cs/design/x"/>' +
			'<xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/en/design/x"/>';
		expect(xml).toContain(
			`<url><loc>https://example.com/en/design/x</loc><lastmod>2026-01-02T00:00:00.000Z</lastmod>${alternates}</url>`,
		);
		expect(xml).toContain(`<url><loc>https://example.com/cs/design/x</loc>${alternates}</url>`);
		expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset /);
	});

	it("has no alternates for a page in one language", () => {
		const xml = sitemapXml("https://example.com", [{ cs: { path: "/cs/about" } }]);
		expect(xml).toContain("<url><loc>https://example.com/cs/about</loc></url>");
		expect(xml).not.toContain("xhtml:link rel");
	});

	it("escapes URLs", () => {
		const xml = sitemapXml("https://example.com", [{ en: { path: "/en/category/a?x=1&page=2" } }]);
		expect(xml).toContain("<loc>https://example.com/en/category/a?x=1&amp;page=2</loc>");
	});
});

describe("robotsTxt", () => {
	it("points to the sitemap and keeps crawlers out of server functions", () => {
		expect(robotsTxt("https://example.com")).toBe(
			"User-agent: *\nDisallow: /_serverFn/\n\nSitemap: https://example.com/sitemap.xml\n",
		);
	});
});

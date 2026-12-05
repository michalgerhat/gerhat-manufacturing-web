import { describe, expect, it } from "vitest";
import { placeholderMedia, placeholderPhoto } from "#/mocks/fixtures";
import {
	breadcrumbLd,
	designLd,
	itemListLd,
	pageHead,
	pageTitle,
	type SiteSeo,
	shareImage,
	summarize,
	toPageSeo,
} from "./seo";

const resolve = (url: string) => new URL(url, "https://cms.test/").href;

const site: SiteSeo = {
	siteName: "Site",
	origin: "https://example.com",
	description: "Default description.",
	image: null,
};

const metaContent = (meta: ReturnType<typeof pageHead>["meta"], key: string) =>
	meta.find((tag) => tag.name === key || tag.property === key)?.content;

describe("shareImage", () => {
	it("prefers Strapi's large format, with an absolute URL", () => {
		expect(shareImage(placeholderPhoto("x"), resolve)).toEqual({
			url: "https://cms.test/uploads/large_x.jpg?v=mjuohs00",
			width: 1000,
			height: 525,
			alt: "Placeholder x",
		});
	});

	it("uses the original without a large format", () => {
		const photo = { ...placeholderPhoto("x"), formats: null };
		expect(shareImage(photo, resolve)?.url).toBe("https://cms.test/uploads/x.jpg?v=mjuohs00");
	});

	it("skips SVGs and missing images", () => {
		expect(shareImage(placeholderMedia("x"), resolve)).toBeNull();
		expect(shareImage(null, resolve)).toBeNull();
	});
});

describe("toPageSeo", () => {
	it("treats blanks as unset", () => {
		expect(
			toPageSeo({ metaTitle: " ", metaDescription: "", noindex: null, ogImage: null }, resolve),
		).toEqual({ metaTitle: null, metaDescription: null, image: null, noindex: false });
		expect(toPageSeo(null, resolve).noindex).toBe(false);
	});
});

describe("summarize", () => {
	it("keeps short text and collapses whitespace", () => {
		expect(summarize("  A  short\ntext. ")).toBe("A short text.");
	});

	it("cuts long text at a word boundary with an ellipsis", () => {
		const text = `${"word ".repeat(50)}end`;
		const summary = summarize(text, 32);
		expect(summary.length).toBeLessThanOrEqual(32);
		expect(summary).toMatch(/^word( word)*…$/);
	});
});

describe("pageTitle", () => {
	it("adds the site name, unless the title is the site name", () => {
		expect(pageTitle("Page", "Site")).toBe("Page | Site");
		expect(pageTitle("Site", "Site")).toBe("Site");
	});
});

describe("pageHead", () => {
	it("links the canonical URL and every language version, with x-default on English", () => {
		const { links } = pageHead({
			site,
			locale: "cs",
			path: "/cs/category/x?page=2",
			title: "T",
			alternates: ["en", "cs"],
		});
		expect(links).toEqual([
			{ rel: "canonical", href: "https://example.com/cs/category/x?page=2" },
			{ rel: "alternate", hrefLang: "en", href: "https://example.com/en/category/x?page=2" },
			{ rel: "alternate", hrefLang: "cs", href: "https://example.com/cs/category/x?page=2" },
			{ rel: "alternate", hrefLang: "x-default", href: "https://example.com/en/category/x?page=2" },
		]);
	});

	it("has no x-default without an English version", () => {
		const { links } = pageHead({
			site,
			locale: "cs",
			path: "/cs/a",
			title: "T",
			alternates: ["cs"],
		});
		expect(links.map((link) => link.hrefLang)).toEqual([undefined, "cs"]);
	});

	it("keeps a noindex page out of search: robots meta, no canonical or alternates", () => {
		const { meta, links } = pageHead({
			site,
			locale: "en",
			path: "/en/search?q=x",
			title: "T",
			alternates: ["en", "cs"],
			noindex: true,
		});
		expect(metaContent(meta, "robots")).toBe("noindex");
		expect(links).toEqual([]);
	});

	it("fills Open Graph and Twitter tags, falling back to the site's description", () => {
		const { meta } = pageHead({
			site,
			locale: "en",
			path: "/en",
			title: "Home",
			alternates: ["en", "cs"],
		});
		expect(meta[0]).toEqual({ title: "Home" });
		expect(metaContent(meta, "description")).toBe("Default description.");
		expect(metaContent(meta, "og:description")).toBe("Default description.");
		expect(metaContent(meta, "og:url")).toBe("https://example.com/en");
		expect(metaContent(meta, "og:locale")).toBe("en_US");
		expect(metaContent(meta, "og:locale:alternate")).toBe("cs_CZ");
		expect(metaContent(meta, "og:image")).toBeUndefined();
		expect(metaContent(meta, "twitter:card")).toBe("summary");
	});

	it("describes the share image and uses the large Twitter card with one", () => {
		const { meta } = pageHead({
			site,
			locale: "en",
			path: "/en",
			title: "Home",
			image: { url: "https://cms.test/a.jpg", width: 1000, height: 525, alt: "Alt" },
		});
		expect(metaContent(meta, "og:image")).toBe("https://cms.test/a.jpg");
		expect(metaContent(meta, "og:image:width")).toBe("1000");
		expect(metaContent(meta, "og:image:alt")).toBe("Alt");
		expect(metaContent(meta, "twitter:card")).toBe("summary_large_image");
	});

	it("adds each structured-data object as a JSON-LD script that CMS text can't close", () => {
		const { scripts } = pageHead({
			site,
			locale: "en",
			path: "/en",
			title: "T",
			jsonLd: [{ name: "</script><script>alert(1)</script> & more" }],
		});
		expect(scripts).toHaveLength(1);
		expect(scripts[0]?.type).toBe("application/ld+json");
		expect(scripts[0]?.children).not.toMatch(/[<>&]/);
		expect(JSON.parse(scripts[0]?.children ?? "")).toEqual({
			name: "</script><script>alert(1)</script> & more",
		});
	});
});

describe("structured data", () => {
	it("numbers breadcrumb items from 1", () => {
		expect(breadcrumbLd([{ name: "Home", url: "https://example.com/en" }]).itemListElement).toEqual(
			[{ "@type": "ListItem", position: 1, name: "Home", item: "https://example.com/en" }],
		);
	});

	it("continues list positions across pages", () => {
		expect(itemListLd(["https://example.com/a"], 24).itemListElement[0]?.position).toBe(25);
	});

	const design = {
		origin: "https://example.com",
		url: "https://example.com/en/design/x",
		locale: "en" as const,
		name: "X",
		description: null,
		images: ["data:image/svg+xml,x", "https://cms.test/a.jpg"],
		keywords: ["PLA", "Gift"],
		category: "Organizers",
		storeUrls: [],
	};

	it("describes a design as a CreativeWork with crawlable images only", () => {
		const ld = designLd(design);
		expect(ld).toMatchObject({
			"@type": "CreativeWork",
			name: "X",
			image: ["https://cms.test/a.jpg"],
			keywords: "PLA, Gift",
			genre: "Organizers",
			creator: { "@id": "https://example.com/#organization" },
		});
		expect(ld).not.toHaveProperty("offers");
		expect(ld).not.toHaveProperty("description");
	});

	it("lists store links as offers with a URL", () => {
		expect(designLd({ ...design, storeUrls: ["https://store.test/x"] }).offers).toEqual([
			{ "@type": "Offer", url: "https://store.test/x" },
		]);
	});
});

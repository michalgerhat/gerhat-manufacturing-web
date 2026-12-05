import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { designs, placeholderMedia, placeholderPhoto } from "#/mocks/fixtures";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadDesignPage } from "./design.server";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
	vi.stubEnv("STRAPI_URL", "http://cms.test");
	vi.stubEnv("STRAPI_API_TOKEN", MOCK_TOKEN);
	clearCache();
});
afterEach(() => {
	server.resetHandlers();
	vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe("loadDesignPage", () => {
	it("joins localized text with the default locale's media and relations", async () => {
		const data = await loadDesignPage({ locale: "cs", slug: "standard-design-1" });
		expect(data).toMatchObject({
			slug: "standard-design-1",
			kind: "standard",
			title: "[cs] Standard design 1",
			excerpt: "[cs] Placeholder excerpt.",
			specs: [
				{ label: "[cs] Material", value: "PLA" },
				{ label: "[cs] Print time", value: "4 h" },
			],
			storeLinks: [
				{
					platform: "own-store",
					url: "https://example.com/store/item",
					price: { amount: 99, currency: "CZK" },
				},
				{ platform: "printables", url: "https://example.com/printables/item", price: null },
			],
			availableLocales: ["en", "cs"],
		});
		expect(data?.description).toContain("## [cs] Heading");
	});

	it("puts the cover first in the gallery, then the gallery files", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-1" });
		expect(data?.gallery.map((item) => item.type === "image" && item.image.alt)).toEqual([
			"Placeholder standard-design-1",
			"Placeholder standard-design-1-wide",
			"Placeholder standard-design-1-square",
			"Placeholder standard-design-1-tall",
		]);
	});

	it("leaves out tags without a translation", async () => {
		expect((await loadDesignPage({ locale: "en", slug: "standard-design-1" }))?.tags).toEqual([
			"[en] Tag 1",
			"[en] Tag 3 (not translated)",
		]);
		expect((await loadDesignPage({ locale: "cs", slug: "standard-design-1" }))?.tags).toEqual([
			"[cs] Tag 1",
		]);
	});

	it("builds the breadcrumb from the primary category and its ancestors", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-3" });
		expect(data?.categories).toEqual([
			{ slug: "category-a", name: "[en] Category A" },
			{ slug: "category-a2", name: "[en] Category A2" },
			{ slug: "category-a2a", name: "[en] Category A2a" },
		]);
	});

	it("falls back to the first category without a primary one", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-6" });
		expect(data?.categories).toEqual([{ slug: "category-b", name: "[en] Category B" }]);
	});

	it("relates items in the same primary category first, never the item itself", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-1" });
		// Both share the primary category A1; the halo design is in A (A1's parent), which
		// doesn't count.
		expect(data?.related.map((design) => design.slug)).toEqual([
			"standard-design-2",
			"standard-design-7",
		]);
	});

	it("relates only translated items", async () => {
		const data = await loadDesignPage({ locale: "cs", slug: "standard-design-1" });
		expect(data?.related.map((design) => design.slug)).toEqual(["standard-design-2"]);
	});

	it("returns null for unknown and untranslated designs", async () => {
		expect(await loadDesignPage({ locale: "en", slug: "nope" })).toBeNull();
		expect(await loadDesignPage({ locale: "cs", slug: "standard-design-7" })).toBeNull();
	});

	it("reports only the locales a design is published in", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-7" });
		expect(data?.availableLocales).toEqual(["en"]);
	});

	it("returns the design's SEO overrides with an absolute share image", async () => {
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-2" });
		expect(data?.seo).toMatchObject({
			metaTitle: "[en] SEO title",
			metaDescription: "[en] SEO description.",
			image: { url: "http://cms.test/uploads/large_share-proj-2.jpg?v=mjuohs00" },
			noindex: false,
		});
		const hidden = await loadDesignPage({ locale: "en", slug: "standard-design-6" });
		expect(hidden?.seo.noindex).toBe(true);
	});

	it("offers hreflang alternates only for language versions that may be indexed", async () => {
		expect(
			(await loadDesignPage({ locale: "en", slug: "standard-design-1" }))?.alternateLocales,
		).toEqual(["en", "cs"]);
		// Marked noindex in both locales: still switchable, never an alternate.
		const hidden = await loadDesignPage({ locale: "en", slug: "standard-design-6" });
		expect(hidden?.availableLocales).toEqual(["en", "cs"]);
		expect(hidden?.alternateLocales).toEqual([]);
	});

	it("falls back to a raster cover or gallery image for link previews", async () => {
		// An SVG cover (skipped), then a photo in the gallery.
		const design = designs("en").find((candidate) => candidate.documentId === "proj-1");
		server.use(
			http.get("*/api/designs/proj-1", () =>
				HttpResponse.json({
					data: { ...design, cover: placeholderMedia("svg"), gallery: [placeholderPhoto("photo")] },
					meta: {},
				}),
			),
		);
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-1" });
		expect(data?.shareImage?.url).toBe("http://cms.test/uploads/large_photo.jpg?v=mjuohs00");
	});

	it("summarizes the description as plain text", async () => {
		const data = await loadDesignPage({ locale: "cs", slug: "standard-design-1" });
		expect(data?.summary).toMatch(/^\[cs\] Heading/);
		expect(data?.summary?.length).toBeLessThanOrEqual(160);
	});

	it("gives standard designs no blocks", async () => {
		expect((await loadDesignPage({ locale: "en", slug: "standard-design-1" }))?.blocks).toEqual([]);
	});

	it("maps a standard design's video from the page's locale", async () => {
		const data = await loadDesignPage({ locale: "cs", slug: "standard-design-1" });
		expect(data?.video).toMatchObject({
			type: "video",
			caption: "[cs] Design video caption",
			video: {
				type: "embed",
				provider: "youtube",
				url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
			},
		});
		expect((await loadDesignPage({ locale: "en", slug: "standard-design-3" }))?.video).toBeNull();
	});

	it("gives halo designs no separate video", async () => {
		expect((await loadDesignPage({ locale: "en", slug: "halo-design" }))?.video).toBeNull();
	});

	it("maps a halo design's blocks from the page's locale", async () => {
		const data = await loadDesignPage({ locale: "cs", slug: "halo-design" });
		expect(data?.kind).toBe("halo");
		expect(data?.blocks).toHaveLength(10);
		expect(data?.blocks[0]).toMatchObject({ type: "hero", heading: "[cs] Hero heading" });
		// The Store CTA has no links of its own, so it gets the design's.
		expect(data?.blocks.find((block) => block.type === "store-cta")).toMatchObject({
			links: [{ platform: "own-store" }, { platform: "printables" }],
		});
	});

	it("asks Strapi for every block type with its media", async () => {
		let query = "";
		server.use(
			http.get("*/api/designs/proj-halo", ({ request }) => {
				const url = new URL(request.url);
				if (url.searchParams.get("locale") === "cs") query = decodeURIComponent(url.search);
			}),
		);
		await loadDesignPage({ locale: "cs", slug: "halo-design" });
		for (const component of [
			"hero",
			"rich-text",
			"media-text",
			"gallery",
			"video",
			"feature-grid",
			"specs",
			"store-cta",
			"large-heading",
			"steps",
		]) {
			expect(query).toContain(`populate[body][on][blocks.${component}][populate]`);
		}
		expect(query).toContain(
			"populate[body][on][blocks.steps][populate][items][populate][media][fields][0]=url",
		);
	});

	it("leaves out a block that can't render and logs it", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		server.use(
			http.get("*/api/designs/proj-halo", ({ request }) => {
				if (new URL(request.url).searchParams.get("locale") !== "cs") return;
				return HttpResponse.json({
					data: {
						title: "[cs] Halo design",
						excerpt: null,
						description: null,
						body: [
							{ __component: "blocks.unknown", id: 1 },
							{ __component: "blocks.rich-text", id: 2, body: "Text" },
						],
					},
					meta: {},
				});
			}),
		);
		const data = await loadDesignPage({ locale: "cs", slug: "halo-design" });
		expect(data?.blocks).toEqual([{ key: "blocks.rich-text:2", type: "rich-text", body: "Text" }]);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining("blocks.unknown"));
		warn.mockRestore();
	});

	it("drops store links that aren't http(s)", async () => {
		server.use(
			http.get("*/api/designs/proj-1", ({ request }) => {
				const locale = new URL(request.url).searchParams.get("locale");
				if (locale !== "en") return;
				return HttpResponse.json({
					data: {
						kind: "standard",
						storeLinks: [
							{ platform: "other", url: "javascript:alert(1)", price: 10, currency: "CZK" },
							{ platform: "etsy", url: "https://example.com/etsy", price: null, currency: null },
						],
					},
					meta: {},
				});
			}),
		);
		const data = await loadDesignPage({ locale: "en", slug: "standard-design-1" });
		expect(data?.storeLinks).toEqual([
			{ platform: "etsy", url: "https://example.com/etsy", price: null },
		]);
	});
});

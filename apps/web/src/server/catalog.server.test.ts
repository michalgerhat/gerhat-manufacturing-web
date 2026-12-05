import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadCategoryPage } from "./catalog.server";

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

const slugs = (data: Awaited<ReturnType<typeof loadCategoryPage>>) =>
	data?.designs.map((design) => design.slug);

describe("loadCategoryPage", () => {
	it("lists items from the category and all its descendants once, in default order", async () => {
		const data = await loadCategoryPage({ locale: "en", slug: "category-a" });
		expect(data?.category).toEqual({ slug: "category-a", name: "[en] Category A" });
		// proj-2 is in A1 and B1, the halo design in A and B1: each appears once.
		expect(slugs(data)).toEqual([
			"halo-design",
			"standard-design-2",
			"standard-design-1",
			"standard-design-3",
			"standard-design-4",
			"standard-design-7",
		]);
		expect(data?.total).toBe(6);
		expect(data?.subcategories).toEqual([
			{ slug: "category-a1", name: "[en] Category A1" },
			{ slug: "category-a2", name: "[en] Category A2" },
		]);
		expect(data?.ancestors).toEqual([]);
		expect(data?.availableLocales).toEqual(["en", "cs"]);
	});

	it("leaves out items without a translation in the locale", async () => {
		const data = await loadCategoryPage({ locale: "cs", slug: "category-a1" });
		expect(slugs(data)).toEqual(["standard-design-2", "standard-design-1"]);
		expect(data?.designs[0]).toMatchObject({
			title: "[cs] Standard design 2",
			excerpt: "[cs] Placeholder excerpt.",
			image: { alt: "Placeholder standard-design-2", width: 1200, height: 900 },
		});
	});

	it("builds the breadcrumb trail from the category's ancestors", async () => {
		const data = await loadCategoryPage({ locale: "cs", slug: "category-a2a" });
		expect(data?.ancestors).toEqual([
			{ slug: "category-a", name: "[cs] Category A" },
			{ slug: "category-a2", name: "[cs] Category A2" },
		]);
	});

	it("sorts by localized title on request", async () => {
		const data = await loadCategoryPage({ locale: "en", slug: "category-d", sort: "name-desc" });
		expect(slugs(data)?.slice(0, 3)).toEqual(["item-30", "item-29", "item-28"]);
	});

	it("paginates 24 per page", async () => {
		const first = await loadCategoryPage({ locale: "en", slug: "category-d", sort: "name-asc" });
		expect(first).toMatchObject({ page: 1, pageCount: 2, total: 30 });
		expect(first?.designs).toHaveLength(24);
		expect(slugs(first)?.slice(0, 3)).toEqual(["item-1", "item-2", "item-3"]);
		const second = await loadCategoryPage({
			locale: "en",
			slug: "category-d",
			sort: "name-asc",
			page: 2,
		});
		expect(slugs(second)).toEqual([
			"item-25",
			"item-26",
			"item-27",
			"item-28",
			"item-29",
			"item-30",
		]);
	});

	it("clamps a page past the end to the last page", async () => {
		const data = await loadCategoryPage({ locale: "en", slug: "category-d", page: 9 });
		expect(data).toMatchObject({ page: 2, pageCount: 2 });
		expect(data?.designs).toHaveLength(6);
	});

	it("returns the category's localized description, or null without one", async () => {
		expect((await loadCategoryPage({ locale: "cs", slug: "category-a" }))?.description).toBe(
			"[cs] Placeholder **category** description.",
		);
		expect((await loadCategoryPage({ locale: "en", slug: "category-b" }))?.description).toBeNull();
	});

	it("summarizes the description as plain text for the meta description", async () => {
		const data = await loadCategoryPage({ locale: "cs", slug: "category-a" });
		expect(data?.summary).toBe("[cs] Placeholder category description.");
	});

	it("returns the category's SEO overrides with an absolute share image", async () => {
		const data = await loadCategoryPage({ locale: "cs", slug: "category-a2a" });
		expect(data?.seo).toEqual({
			metaTitle: "[cs] SEO title",
			metaDescription: "[cs] SEO description.",
			image: {
				url: "http://cms.test/uploads/large_share-cat-a2a.jpg?v=mjuohs00",
				width: 1000,
				height: 525,
				alt: "Placeholder share-cat-a2a",
			},
			noindex: false,
		});
		// The fixture covers are SVGs, which link previews can't show.
		expect(data?.shareImage).toBeNull();
	});

	it("returns null for unknown and untranslated categories", async () => {
		expect(await loadCategoryPage({ locale: "en", slug: "nope" })).toBeNull();
		expect(await loadCategoryPage({ locale: "cs", slug: "category-b1" })).toBeNull();
	});

	it("reports only the locales a category is published in", async () => {
		const data = await loadCategoryPage({ locale: "en", slug: "category-b1" });
		expect(data?.availableLocales).toEqual(["en"]);
		// The Czech sub-category list leaves out the untranslated B1.
		const parent = await loadCategoryPage({ locale: "cs", slug: "category-b" });
		expect(parent?.subcategories).toEqual([]);
	});
});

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
	data?.projects.map((project) => project.slug);

describe("loadCategoryPage", () => {
	it("lists items from the category and all its descendants once, in default order", async () => {
		const data = await loadCategoryPage({ locale: "en", slug: "category-a" });
		expect(data?.category).toEqual({ slug: "category-a", name: "[en] Category A" });
		// proj-2 is in A1 and B1, the halo project in A and B1: each appears once.
		expect(slugs(data)).toEqual([
			"halo-project",
			"standard-project-2",
			"standard-project-1",
			"standard-project-3",
			"standard-project-4",
			"standard-project-7",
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
		expect(slugs(data)).toEqual(["standard-project-2", "standard-project-1"]);
		expect(data?.projects[0]).toMatchObject({
			title: "[cs] Standard project 2",
			excerpt: "[cs] Placeholder excerpt.",
			image: { alt: "Placeholder standard-project-2", width: 1200, height: 900 },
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
		expect(first?.projects).toHaveLength(24);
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
		expect(data?.projects).toHaveLength(6);
	});

	it("returns the category's localized description, or null without one", async () => {
		expect((await loadCategoryPage({ locale: "cs", slug: "category-a" }))?.description).toBe(
			"[cs] Placeholder **category** description.",
		);
		expect((await loadCategoryPage({ locale: "en", slug: "category-b" }))?.description).toBeNull();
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

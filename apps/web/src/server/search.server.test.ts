import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadSearchPage, loadSearchSuggestions } from "./search.server";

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

const slugs = (data: { designs: { slug: string }[] }) => data.designs.map((design) => design.slug);

describe("loadSearchPage", () => {
	it("finds designs by title, best match first, as cards in the locale", async () => {
		const data = await loadSearchPage({ locale: "cs", q: "  standard   design 2 " });
		expect(data.query).toBe("standard design 2");
		expect(slugs(data)[0]).toBe("standard-design-2");
		expect(data.designs[0]).toMatchObject({
			title: "[cs] Standard design 2",
			excerpt: "[cs] Placeholder excerpt.",
		});
	});

	it("finds designs by tag name in the locale, ignoring diacritics", async () => {
		const data = await loadSearchPage({ locale: "cs", q: "sroubky" });
		expect(slugs(data).toSorted()).toEqual(["standard-design-2", "standard-design-5"]);
		expect((await loadSearchPage({ locale: "en", q: "screws" })).total).toBe(2);
		// The Czech tag name isn't in the English index.
		expect((await loadSearchPage({ locale: "en", q: "sroubky" })).total).toBe(0);
	});

	it("finds designs by the names of their categories and the categories above them", async () => {
		// standard-design-3 is in A2a, under A2 under A.
		const data = await loadSearchPage({ locale: "en", q: "category a2" });
		expect(slugs(data)).toEqual(expect.arrayContaining(["standard-design-3", "standard-design-4"]));
		expect(slugs(data)).not.toContain("standard-design-6");
	});

	it("finds designs by words in their description", async () => {
		const data = await loadSearchPage({ locale: "en", q: "placeholder paragraph" });
		expect(slugs(data)).toContain("standard-design-1");
		// Designs without a description don't match the paragraph's words.
		expect(slugs(data)).not.toContain("item-1");
	});

	it("leaves out designs without a translation in the locale", async () => {
		expect(slugs(await loadSearchPage({ locale: "en", q: "standard design 7" }))).toEqual([
			"standard-design-7",
		]);
		expect((await loadSearchPage({ locale: "cs", q: "standard design 7" })).total).toBe(0);
	});

	it("paginates 24 per page and clamps a page past the end", async () => {
		const first = await loadSearchPage({ locale: "en", q: "item" });
		expect(first).toMatchObject({ page: 1, pageCount: 2, total: 30 });
		expect(first.designs).toHaveLength(24);
		const last = await loadSearchPage({ locale: "en", q: "item", page: 9 });
		expect(last).toMatchObject({ page: 2, pageCount: 2 });
		expect(last.designs).toHaveLength(6);
	});

	it("has no results for an empty or one-letter query", async () => {
		expect(await loadSearchPage({ locale: "en" })).toEqual({
			query: "",
			designs: [],
			page: 1,
			pageCount: 1,
			total: 0,
		});
		expect((await loadSearchPage({ locale: "en", q: "s" })).total).toBe(0);
	});
});

describe("loadSearchSuggestions", () => {
	it("returns the best six matches and the total", async () => {
		const data = await loadSearchSuggestions("en", "item");
		expect(data.query).toBe("item");
		expect(data.designs).toHaveLength(6);
		expect(data.total).toBe(30);
	});
});

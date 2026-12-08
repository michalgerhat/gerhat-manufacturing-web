import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadLayoutData } from "./layout.server";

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

describe("loadLayoutData", () => {
	it("builds the menu from default-locale structure with localized names", async () => {
		const data = await loadLayoutData("cs");
		expect(data.siteName).toBe("Gerhat Manufacturing");
		expect(data.tagline).toBe("[cs] Tagline");
		expect(data.contactAddress).toBe("[cs] Street 1\n123 45 City");
		expect(data.menu).toEqual([
			{
				slug: "category-a",
				name: "[cs] Category A",
				children: [
					{ slug: "category-a1", name: "[cs] Category A1", children: [] },
					{ slug: "category-a2", name: "[cs] Category A2", children: [] },
				],
			},
			// B1 has no Czech translation, C is hidden from the menu.
			{ slug: "category-b", name: "[cs] Category B", children: [] },
			{ slug: "category-d", name: "[cs] Category D with a longer name", children: [] },
		]);
	});

	it("carries Global's default SEO description and share image", async () => {
		const data = await loadLayoutData("cs");
		expect(data.seo).toEqual({
			description: "[cs] Default description.",
			image: {
				url: "http://cms.test/uploads/large_share-default.jpg?v=mjuohs00",
				width: 1000,
				height: 525,
				alt: "Placeholder share-default",
			},
		});
	});

	it("falls back to the tagline without a default SEO description", async () => {
		server.use(
			http.get("*/api/global", () =>
				HttpResponse.json({ data: { siteName: "Site", tagline: "Tagline" }, meta: {} }),
			),
		);
		expect((await loadLayoutData("en")).seo).toEqual({ description: "Tagline", image: null });
	});

	it("lists footer categories unless Global turns them off", async () => {
		expect((await loadLayoutData("en")).showFooterCategories).toBe(true);
		clearCache();
		server.use(
			http.get("*/api/global", () =>
				HttpResponse.json({ data: { siteName: "Site", tagline: null }, meta: {} }),
			),
		);
		// An entry saved before the switch existed has no value: still on.
		expect((await loadLayoutData("en")).showFooterCategories).toBe(true);
		clearCache();
		server.use(
			http.get("*/api/global", () =>
				HttpResponse.json({
					data: { siteName: "Site", tagline: null, showFooterCategories: false },
					meta: {},
				}),
			),
		);
		expect((await loadLayoutData("en")).showFooterCategories).toBe(false);
	});

	it("falls back to the default-locale global when the locale has none", async () => {
		server.use(
			http.get("*/api/global", ({ request }) =>
				new URL(request.url).searchParams.get("locale") === "cs"
					? HttpResponse.json({ data: null }, { status: 404 })
					: HttpResponse.json({
							data: { siteName: "Fallback", tagline: "[en] Tagline" },
							meta: {},
						}),
			),
		);
		const data = await loadLayoutData("cs");
		expect(data.siteName).toBe("Fallback");
	});

	it("fails loudly without credentials", async () => {
		vi.stubEnv("STRAPI_API_TOKEN", "");
		await expect(loadLayoutData("en")).rejects.toThrow(/STRAPI_API_TOKEN/);
	});

	it("fails on a rejected token instead of rendering an empty menu", async () => {
		vi.stubEnv("STRAPI_API_TOKEN", "wrong");
		await expect(loadLayoutData("en")).rejects.toThrow(/401/);
	});

	it("caches per locale", async () => {
		let calls = 0;
		server.events.on("request:start", () => {
			calls++;
		});
		await loadLayoutData("en");
		const first = calls;
		await loadLayoutData("en");
		server.events.removeAllListeners();
		expect(calls).toBe(first);
	});
});

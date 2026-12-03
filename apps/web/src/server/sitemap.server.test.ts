import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadSitemapPages } from "./sitemap.server";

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

const pathsOf = async () =>
	(await loadSitemapPages()).flatMap((page) => Object.values(page).map((version) => version.path));

describe("loadSitemapPages", () => {
	it("lists home, About, privacy, AI disclosure, categories and designs in both locales", async () => {
		const pages = await loadSitemapPages();
		expect(pages[0]).toEqual({
			en: { path: "/en", lastmod: "2026-01-01T00:00:00.000Z" },
			cs: { path: "/cs", lastmod: "2026-01-01T00:00:00.000Z" },
		});
		const paths = await pathsOf();
		expect(paths).toEqual(
			expect.arrayContaining([
				"/en/about",
				"/cs/about",
				"/en/privacy",
				"/cs/privacy",
				"/en/ai-disclosure",
				"/cs/ai-disclosure",
				"/en/category/category-a",
				"/cs/category/category-a",
				"/en/design/standard-design-1",
				"/cs/design/standard-design-1",
			]),
		);
	});

	it("lists an untranslated document only in the locales it is published in", async () => {
		const pages = await loadSitemapPages();
		expect(pages).toContainEqual({
			en: { path: "/en/design/standard-design-7", lastmod: "2026-01-01T00:00:00.000Z" },
		});
		expect(pages).toContainEqual({
			en: { path: "/en/category/category-b1", lastmod: "2026-01-01T00:00:00.000Z" },
		});
	});

	it("leaves out documents marked noindex", async () => {
		const paths = await pathsOf();
		expect(paths.filter((path) => /standard-design-6|category-c$/.test(path))).toEqual([]);
	});

	it("leaves out About without a translation that can render", async () => {
		server.use(
			http.get("*/api/about", () =>
				HttpResponse.json({ data: { title: " ", updatedAt: "2026-01-01" }, meta: {} }),
			),
		);
		expect((await pathsOf()).filter((path) => path.endsWith("/about"))).toEqual([]);
	});

	it("leaves out a document the default locale doesn't serve", async () => {
		server.use(
			http.get("*/api/designs", ({ request }) => {
				const locale = new URL(request.url).searchParams.get("locale");
				const data =
					locale === "cs"
						? [{ documentId: "orphan", slug: "orphan", updatedAt: "2026-01-01" }]
						: [];
				return HttpResponse.json({
					data,
					meta: { pagination: { page: 1, pageSize: 100, pageCount: 1, total: data.length } },
				});
			}),
		);
		expect((await pathsOf()).filter((path) => path.includes("/design/"))).toEqual([]);
	});
});

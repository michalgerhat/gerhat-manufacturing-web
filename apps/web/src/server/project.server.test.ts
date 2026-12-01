import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadProjectPage } from "./project.server";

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

describe("loadProjectPage", () => {
	it("joins localized text with the default locale's media and relations", async () => {
		const data = await loadProjectPage({ locale: "cs", slug: "standard-project-1" });
		expect(data).toMatchObject({
			slug: "standard-project-1",
			kind: "standard",
			title: "[cs] Standard project 1",
			excerpt: "[cs] Placeholder excerpt.",
			specs: [
				{ label: "[cs] Material", value: "PLA" },
				{ label: "[cs] Print time", value: "4 h" },
			],
			storeLinks: [
				{ platform: "own-store", url: "https://example.com/store/item", label: null },
				{ platform: "printables", url: "https://example.com/printables/item", label: null },
			],
			availableLocales: ["en", "cs"],
		});
		expect(data?.description).toContain("## [cs] Heading");
	});

	it("puts the cover first in the gallery, then the gallery files", async () => {
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-1" });
		expect(data?.gallery.map((item) => item.type === "image" && item.image.alt)).toEqual([
			"Placeholder standard-project-1",
			"Placeholder standard-project-1-wide",
			"Placeholder standard-project-1-square",
			"Placeholder standard-project-1-tall",
		]);
	});

	it("leaves out tags without a translation", async () => {
		expect((await loadProjectPage({ locale: "en", slug: "standard-project-1" }))?.tags).toEqual([
			"[en] Tag 1",
			"[en] Tag 3 (not translated)",
		]);
		expect((await loadProjectPage({ locale: "cs", slug: "standard-project-1" }))?.tags).toEqual([
			"[cs] Tag 1",
		]);
	});

	it("builds the breadcrumb from the primary category and its ancestors", async () => {
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-3" });
		expect(data?.categories).toEqual([
			{ slug: "category-a", name: "[en] Category A" },
			{ slug: "category-a2", name: "[en] Category A2" },
			{ slug: "category-a2a", name: "[en] Category A2a" },
		]);
	});

	it("falls back to the first category without a primary one", async () => {
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-6" });
		expect(data?.categories).toEqual([{ slug: "category-b", name: "[en] Category B" }]);
	});

	it("relates items in the same primary category first, never the item itself", async () => {
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-1" });
		// Both share the primary category A1; the halo project is in A (A1's parent), which
		// doesn't count.
		expect(data?.related.map((project) => project.slug)).toEqual([
			"standard-project-2",
			"standard-project-7",
		]);
	});

	it("relates only translated items", async () => {
		const data = await loadProjectPage({ locale: "cs", slug: "standard-project-1" });
		expect(data?.related.map((project) => project.slug)).toEqual(["standard-project-2"]);
	});

	it("returns null for unknown and untranslated projects", async () => {
		expect(await loadProjectPage({ locale: "en", slug: "nope" })).toBeNull();
		expect(await loadProjectPage({ locale: "cs", slug: "standard-project-7" })).toBeNull();
	});

	it("reports only the locales a project is published in", async () => {
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-7" });
		expect(data?.availableLocales).toEqual(["en"]);
	});

	it("drops store links that aren't http(s)", async () => {
		server.use(
			http.get("*/api/projects/proj-1", ({ request }) => {
				const locale = new URL(request.url).searchParams.get("locale");
				if (locale !== "en") return;
				return HttpResponse.json({
					data: {
						kind: "standard",
						storeLinks: [
							{ platform: "other", url: "javascript:alert(1)", label: "Bad" },
							{ platform: "etsy", url: "https://example.com/etsy", label: "  " },
						],
					},
					meta: {},
				});
			}),
		);
		const data = await loadProjectPage({ locale: "en", slug: "standard-project-1" });
		expect(data?.storeLinks).toEqual([
			{ platform: "etsy", url: "https://example.com/etsy", label: null },
		]);
	});
});

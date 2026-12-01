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

	it("gives standard projects no blocks", async () => {
		expect((await loadProjectPage({ locale: "en", slug: "standard-project-1" }))?.blocks).toEqual(
			[],
		);
	});

	it("maps a halo project's blocks from the page's locale", async () => {
		const data = await loadProjectPage({ locale: "cs", slug: "halo-project" });
		expect(data?.kind).toBe("halo");
		expect(data?.blocks).toHaveLength(10);
		expect(data?.blocks[0]).toMatchObject({ type: "hero", heading: "[cs] Hero heading" });
		// The Store CTA has no links of its own, so it gets the project's.
		expect(data?.blocks.find((block) => block.type === "store-cta")).toMatchObject({
			links: [{ platform: "own-store" }, { platform: "printables" }],
		});
	});

	it("asks Strapi for every block type with its media", async () => {
		let query = "";
		server.use(
			http.get("*/api/projects/proj-halo", ({ request }) => {
				const url = new URL(request.url);
				if (url.searchParams.get("locale") === "cs") query = decodeURIComponent(url.search);
			}),
		);
		await loadProjectPage({ locale: "cs", slug: "halo-project" });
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
			http.get("*/api/projects/proj-halo", ({ request }) => {
				if (new URL(request.url).searchParams.get("locale") !== "cs") return;
				return HttpResponse.json({
					data: {
						title: "[cs] Halo project",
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
		const data = await loadProjectPage({ locale: "cs", slug: "halo-project" });
		expect(data?.blocks).toEqual([{ key: "blocks.rich-text:2", type: "rich-text", body: "Text" }]);
		expect(warn).toHaveBeenCalledWith(expect.stringContaining("blocks.unknown"));
		warn.mockRestore();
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

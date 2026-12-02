import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers, MOCK_TOKEN } from "#/mocks/handlers";
import { clearCache } from "./cache.server";
import { loadLayoutData } from "./layout.server";
import { loadAboutPage, loadHomePage } from "./pages.server";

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

const notFound = () =>
	HttpResponse.json({ data: null, error: { status: 404, name: "NotFoundError" } }, { status: 404 });

/** Answers 404 for a single type in one locale, as Strapi does without a published translation. */
const unpublishedIn = (path: string, locale: string) =>
	http.get(`*/api/${path}`, ({ request }) => {
		if (new URL(request.url).searchParams.get("locale") === locale) return notFound();
		return undefined;
	});

/** The lanes of a home page: heading and design slugs. */
const lanes = (home: Awaited<ReturnType<typeof loadHomePage>>) =>
	home.blocks.flatMap((block) =>
		block.type === "project-lane"
			? [{ heading: block.heading, slugs: block.projects.map((project) => project.slug) }]
			: [],
	);

describe("loadHomePage", () => {
	it("keeps the CMS order of featured categories and leaves out untranslated ones", async () => {
		const en = await loadHomePage("en");
		expect(en.featuredCategories.map((category) => category.slug)).toEqual([
			"category-d",
			"category-b1",
			"category-a",
			"category-b",
		]);
		const cs = await loadHomePage("cs");
		expect(cs.featuredCategories.map((category) => category.name)).toEqual([
			"[cs] Category D with a longer name",
			"[cs] Category A",
			"[cs] Category B",
		]);
	});

	it("reads featured categories from the default locale only", async () => {
		const locales: (string | null)[] = [];
		server.events.on("request:start", ({ request }) => {
			const url = new URL(request.url);
			if (url.pathname.endsWith("/api/home") && url.search.includes("featuredCategories")) {
				locales.push(url.searchParams.get("locale"));
			}
		});
		await loadHomePage("cs");
		server.events.removeAllListeners();
		expect(locales).toEqual(["en"]);
	});

	it("maps each locale's project lanes in order, with titles and cards", async () => {
		expect(lanes(await loadHomePage("en"))).toEqual([
			{
				heading: "[en] Featured designs",
				slugs: [
					"halo-project",
					"standard-project-7",
					"standard-project-2",
					"standard-project-1",
					"standard-project-3",
					"standard-project-4",
					"standard-project-5",
				],
			},
			{ heading: "[en] New designs", slugs: ["standard-project-6", "standard-project-5"] },
		]);
		const cs = await loadHomePage("cs");
		expect(lanes(cs).map((lane) => lane.heading)).toEqual([
			"[cs] Featured designs",
			"[cs] New designs",
		]);
		const [lane] = cs.blocks;
		expect(lane?.type === "project-lane" && lane.projects[0]).toMatchObject({
			title: "[cs] Halo project",
			excerpt: "[cs] Placeholder excerpt.",
		});
	});

	it("leaves out lane designs that aren't published in the locale, and empty lanes", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		server.use(
			http.get("*/api/home", () =>
				HttpResponse.json({
					data: {
						documentId: "home",
						blocks: [
							{
								__component: "blocks.project-lane",
								id: 1,
								heading: "Lane",
								projects: [
									{ documentId: "gone" },
									{ documentId: "proj-2" },
									{ documentId: "proj-7" },
								],
							},
							{
								__component: "blocks.project-lane",
								id: 2,
								heading: "Empty",
								projects: [{ documentId: "gone" }],
							},
						],
					},
				}),
			),
		);
		expect(lanes(await loadHomePage("cs"))).toEqual([
			{ heading: "Lane", slugs: ["standard-project-2"] },
		]);
		expect(console.warn).toHaveBeenCalledWith(
			"Home (cs): skipped blocks.project-lane: no published designs",
		);
	});

	it("maps the localized hero, the other blocks and the category covers", async () => {
		const cs = await loadHomePage("cs");
		expect(cs.hero).toMatchObject({
			type: "hero",
			heading: "[cs] Home hero heading",
			cta: { label: "[cs] Hero action", url: "/cs/category/category-a" },
		});
		expect(cs.blocks.map((block) => block.type)).toEqual([
			"project-lane",
			"project-lane",
			"rich-text",
		]);
		expect(cs.featuredCategories.find((c) => c.slug === "category-a")?.image).not.toBeNull();
		expect(cs.featuredCategories.find((c) => c.slug === "category-b")?.image).toBeNull();
	});

	it("renders an empty home when none is published", async () => {
		server.use(http.get("*/api/home", notFound));
		expect(await loadHomePage("en")).toEqual({
			hero: null,
			featuredCategories: [],
			blocks: [],
			seo: { metaTitle: null, metaDescription: null },
		});
	});
});

describe("loadAboutPage", () => {
	it("returns the localized title and blocks", async () => {
		const about = await loadAboutPage("cs");
		expect(about?.title).toBe("[cs] About");
		expect(about?.blocks.map((block) => block.type)).toEqual(["hero", "rich-text", "media-text"]);
		expect(about?.availableLocales).toEqual(["en", "cs"]);
	});

	it("is null without a translation, and the footer and switcher know it", async () => {
		server.use(unpublishedIn("about", "cs"));
		expect(await loadAboutPage("cs")).toBeNull();
		expect((await loadAboutPage("en"))?.availableLocales).toEqual(["en"]);
		expect((await loadLayoutData("cs")).hasAbout).toBe(false);
		expect((await loadLayoutData("en")).hasAbout).toBe(true);
	});

	it("treats a blank title as unpublished everywhere", async () => {
		server.use(
			http.get("*/api/about", ({ request }) => {
				if (new URL(request.url).searchParams.get("locale") !== "cs") return undefined;
				return HttpResponse.json({ data: { documentId: "about", title: "  ", blocks: [] } });
			}),
		);
		expect(await loadAboutPage("cs")).toBeNull();
		expect((await loadLayoutData("cs")).hasAbout).toBe(false);
	});

	it("never breaks the layout when the About request fails", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		server.use(http.get("*/api/about", () => new HttpResponse(null, { status: 500 })));
		const layout = await loadLayoutData("en");
		expect(layout.hasAbout).toBe(false);
		expect(layout.menu.length).toBeGreaterThan(0);
	});
});

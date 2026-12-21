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
	vi.restoreAllMocks();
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
		block.type === "design-lane"
			? [{ heading: block.heading, slugs: block.designs.map((design) => design.slug) }]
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

	it("maps each locale's design lanes in order, with titles and cards", async () => {
		expect(lanes(await loadHomePage("en"))).toEqual([
			{
				heading: "[en] Featured designs",
				slugs: [
					"halo-design",
					"standard-design-7",
					"standard-design-2",
					"standard-design-1",
					"standard-design-3",
					"standard-design-4",
					"standard-design-5",
				],
			},
			{ heading: "[en] New designs", slugs: ["standard-design-6", "standard-design-5"] },
		]);
		const cs = await loadHomePage("cs");
		expect(lanes(cs).map((lane) => lane.heading)).toEqual([
			"[cs] Featured designs",
			"[cs] New designs",
		]);
		const [lane] = cs.blocks;
		expect(lane?.type === "design-lane" && lane.designs[0]).toMatchObject({
			title: "[cs] Halo design",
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
								__component: "blocks.design-lane",
								id: 1,
								heading: "Lane",
								designs: [
									{ documentId: "gone" },
									{ documentId: "proj-2" },
									{ documentId: "proj-7" },
								],
							},
							{
								__component: "blocks.design-lane",
								id: 2,
								heading: "Empty",
								designs: [{ documentId: "gone" }],
							},
						],
					},
				}),
			),
		);
		expect(lanes(await loadHomePage("cs"))).toEqual([
			{ heading: "Lane", slugs: ["standard-design-2"] },
		]);
		expect(console.warn).toHaveBeenCalledWith(
			"Home (cs): skipped blocks.design-lane: no published designs",
		);
	});

	it("maps a rich design lane with its text, media and the locale's designs", async () => {
		const rich = (await loadHomePage("cs")).blocks.find(
			(block) => block.type === "rich-design-lane",
		);
		expect(rich).toMatchObject({
			heading: "[cs] Rich lane heading",
			text: "[cs] Rich lane text.",
			media: { type: "image", image: { alt: "Placeholder rich-lane" } },
			cta: { label: "[cs] Rich lane action", url: "/cs/category/category-a" },
		});
		expect(rich?.type === "rich-design-lane" && rich.designs.map((d) => d.slug)).toEqual([
			"standard-design-1",
			"standard-design-2",
			"standard-design-3",
			"standard-design-4",
			"standard-design-5",
			"standard-design-6",
		]);
	});

	it("loads the home without the newest block fields from a CMS that doesn't have them yet", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		// Strapi rejects a populate of a component it doesn't know, or of a field that isn't media
		// there (features' icons were a list of names).
		server.use(
			http.get("*/api/home", ({ request }) => {
				const url = decodeURIComponent(request.url);
				if (!url.includes("blocks.image") && !url.includes("[icon]")) return undefined;
				return HttpResponse.json(
					{ data: null, error: { status: 400, name: "ValidationError" } },
					{ status: 400 },
				);
			}),
		);
		const en = await loadHomePage("en");
		expect(lanes(en).map((lane) => lane.heading)).toEqual([
			"[en] Featured designs",
			"[en] New designs",
		]);
		expect(console.warn).toHaveBeenCalledWith(
			"Home (en): the CMS rejected the newest block fields; loaded without them",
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
			"design-lane",
			"design-lane",
			"rich-design-lane",
			"rich-design-lane",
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
			seo: { metaTitle: null, metaDescription: null, image: null, noindex: false },
			shareImage: null,
			alternateLocales: ["en", "cs"],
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

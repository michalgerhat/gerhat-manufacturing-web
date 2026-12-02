import {
	type About,
	type Category,
	DEFAULT_LOCALE,
	type Global,
	type Home,
	type Locale,
	type Media,
	type Project,
	type Tag,
} from "@gerhat/cms-types";

/**
 * Placeholder CMS content for tests, Storybook and the e2e mock Strapi. Structural only: real
 * content comes from the owner via the CMS. Mirrors the shape of `pnpm cms:seed`.
 *
 * Runs in Node directly (e2e mock server), so it uses relative `.ts` imports and type-only
 * imports from packages.
 */

const meta = (documentId: string, locale: Locale) => ({
	id: 0,
	documentId,
	locale,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
	publishedAt: "2026-01-01T00:00:00.000Z",
});

interface CategoryFixture {
	documentId: string;
	slug: string;
	parent: string | null;
	order: number | null;
	showInMenu: boolean;
	/** Localized names; a missing locale means the category has no published translation there. */
	name: Partial<Record<Locale, string>>;
}

const categoryFixtures: CategoryFixture[] = [
	{
		documentId: "cat-a",
		slug: "category-a",
		parent: null,
		order: 1,
		showInMenu: true,
		name: { en: "[en] Category A", cs: "[cs] Category A" },
	},
	{
		documentId: "cat-b",
		slug: "category-b",
		parent: null,
		order: 2,
		showInMenu: true,
		name: { en: "[en] Category B", cs: "[cs] Category B" },
	},
	{
		documentId: "cat-c",
		slug: "category-c",
		parent: null,
		order: 3,
		showInMenu: false,
		name: { en: "[en] Category C", cs: "[cs] Category C" },
	},
	{
		documentId: "cat-d",
		slug: "category-d",
		parent: null,
		order: 4,
		showInMenu: true,
		name: { en: "[en] Category D with a longer name", cs: "[cs] Category D with a longer name" },
	},
	{
		documentId: "cat-a1",
		slug: "category-a1",
		parent: "cat-a",
		order: 1,
		showInMenu: true,
		name: { en: "[en] Category A1", cs: "[cs] Category A1" },
	},
	{
		documentId: "cat-a2",
		slug: "category-a2",
		parent: "cat-a",
		order: 2,
		showInMenu: true,
		name: { en: "[en] Category A2", cs: "[cs] Category A2" },
	},
	{
		documentId: "cat-a2a",
		slug: "category-a2a",
		parent: "cat-a2",
		order: 1,
		showInMenu: true,
		name: { en: "[en] Category A2a", cs: "[cs] Category A2a" },
	},
	{
		documentId: "cat-b1",
		slug: "category-b1",
		parent: "cat-b",
		order: 1,
		showInMenu: true,
		name: { en: "[en] Category B1 (not translated)" },
	},
];

/** Published categories in a locale, with `parent` populated as Strapi returns it. */
export function categories(locale: Locale): Category[] {
	return categoryFixtures.flatMap((fixture) => {
		const name = fixture.name[locale];
		if (name === undefined) return [];
		const parent = categoryFixtures.find((candidate) => candidate.documentId === fixture.parent);
		return [
			{
				...meta(fixture.documentId, locale),
				name,
				slug: fixture.slug,
				description:
					fixture.documentId === "cat-a"
						? `[${locale}] Placeholder **category** description.`
						: null,
				order: fixture.order,
				showInMenu: fixture.showInMenu,
				cover:
					fixture.parent === null && fixture.documentId !== "cat-b"
						? placeholderMedia(fixture.slug)
						: null,
				parent: parent
					? ({ ...meta(parent.documentId, locale), slug: parent.slug } as Category)
					: null,
			},
		];
	});
}

/** A neutral grey placeholder image, inline so tests and stories need no file server. */
export function placeholderMedia(name: string, width = 1200, height = 900): Media {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#e5e5e5"/></svg>`;
	return {
		id: 0,
		documentId: `media-${name}`,
		name: `placeholder-${name}.svg`,
		alternativeText: `Placeholder ${name}`,
		caption: null,
		url: `data:image/svg+xml,${encodeURIComponent(svg)}`,
		mime: "image/svg+xml",
		width,
		height,
		size: svg.length,
		formats: null,
	};
}

interface TagFixture {
	documentId: string;
	slug: string;
	name: Partial<Record<Locale, string>>;
}

const tagFixtures: TagFixture[] = [
	{ documentId: "tag-1", slug: "tag-1", name: { en: "[en] Tag 1", cs: "[cs] Tag 1" } },
	{ documentId: "tag-2", slug: "tag-2", name: { en: "[en] Tag 2", cs: "[cs] Tag 2" } },
	{ documentId: "tag-3", slug: "tag-3", name: { en: "[en] Tag 3 (not translated)" } },
];

/** Published tags in a locale. */
export function tags(locale: Locale): Tag[] {
	return tagFixtures.flatMap((fixture) => {
		const name = fixture.name[locale];
		return name === undefined
			? []
			: [{ ...meta(fixture.documentId, locale), slug: fixture.slug, name }];
	});
}

interface ProjectFixture {
	documentId: string;
	slug: string;
	kind: Project["kind"];
	categories: string[];
	/** Breadcrumb category; defaults to the first of `categories`. */
	primary?: string | null;
	tags?: string[];
	/** Placeholder gallery, description, specs and store links (the seed's standard projects). */
	details?: boolean;
	sortIndex: number | null;
	/** Localized titles; a missing locale means no published translation there. */
	title: Partial<Record<Locale, string>>;
}

const both = (title: string) => ({ en: `[en] ${title}`, cs: `[cs] ${title}` });

const projectFixtures: ProjectFixture[] = [
	// Mirrors the seed: varied sortIndex (incl. empty), one item in two branches of the tree.
	{
		documentId: "proj-1",
		slug: "standard-project-1",
		tags: ["tag-1", "tag-3"],
		details: true,
		kind: "standard",
		categories: ["cat-a1"],
		sortIndex: 2,
		title: both("Standard project 1"),
	},
	{
		documentId: "proj-2",
		slug: "standard-project-2",
		tags: ["tag-1", "tag-2"],
		details: true,
		kind: "standard",
		categories: ["cat-a1", "cat-b1"],
		sortIndex: 1,
		title: both("Standard project 2"),
	},
	{
		documentId: "proj-3",
		slug: "standard-project-3",
		tags: ["tag-3"],
		details: true,
		kind: "standard",
		categories: ["cat-a2a"],
		sortIndex: 3,
		title: both("Standard project 3"),
	},
	{
		documentId: "proj-4",
		slug: "standard-project-4",
		details: true,
		kind: "standard",
		categories: ["cat-a2"],
		sortIndex: null,
		title: both("Standard project 4"),
	},
	{
		documentId: "proj-5",
		slug: "standard-project-5",
		tags: ["tag-2"],
		details: true,
		kind: "standard",
		categories: ["cat-b1"],
		sortIndex: 5,
		title: both("Standard project 5"),
	},
	{
		documentId: "proj-6",
		slug: "standard-project-6",
		primary: null,
		kind: "standard",
		categories: ["cat-b"],
		sortIndex: 10,
		title: both("Standard project 6"),
	},
	{
		documentId: "proj-halo",
		slug: "halo-project",
		tags: ["tag-1", "tag-3"],
		details: true,
		kind: "halo",
		categories: ["cat-a", "cat-b1"],
		sortIndex: 0,
		title: both("Halo project"),
	},
	{
		documentId: "proj-7",
		slug: "standard-project-7",
		details: true,
		kind: "standard",
		categories: ["cat-a1"],
		sortIndex: null,
		title: { en: "[en] Standard project 7 (not translated)" },
	},
	// Enough items in one category for several pages; numbered titles test numeric collation.
	...Array.from(
		{ length: 30 },
		(_, index): ProjectFixture => ({
			documentId: `proj-d${index + 1}`,
			slug: `item-${index + 1}`,
			kind: "standard",
			categories: ["cat-d"],
			sortIndex: null,
			title: both(`Item ${index + 1}`),
		}),
	),
];

/** Placeholder Markdown with the elements the description renderer handles. */
export const placeholderMarkdown = (locale: Locale) =>
	[
		`## [${locale}] Heading`,
		"",
		`[${locale}] Placeholder paragraph with **bold**, *italic* and a [link](https://example.com).`,
		"",
		"- One",
		"- Two",
		"- Three",
	].join("\n");

const t = (locale: Locale, text: string) => `[${locale}] ${text}`;

/**
 * The halo project's body: every block type once, like the seed's halo project. Localized as a
 * whole, so each locale has its own copy.
 */
export function haloBody(locale: Locale): NonNullable<Project["body"]> {
	const specs = [
		{ id: 1, label: t(locale, "Material"), value: "PLA" },
		{ id: 2, label: t(locale, "Print time"), value: "4 h" },
	];
	return [
		{
			__component: "blocks.hero",
			id: 1,
			heading: t(locale, "Hero heading"),
			text: t(locale, "Hero text."),
			media: placeholderMedia("hero", 1920, 1080),
			ctaLabel: t(locale, "Hero action"),
			ctaUrl: "https://example.com/store/item",
		},
		{ __component: "blocks.rich-text", id: 2, body: placeholderMarkdown(locale) },
		{
			__component: "blocks.media-text",
			id: 3,
			heading: t(locale, "Media + text"),
			body: placeholderMarkdown(locale),
			media: placeholderMedia("media-text", 1000, 1000),
			mediaPosition: "right",
		},
		{
			__component: "blocks.gallery",
			id: 4,
			heading: t(locale, "Gallery"),
			items: [
				placeholderMedia("block-wide", 1920, 1080),
				placeholderMedia("block-square", 1000, 1000),
				placeholderMedia("block-tall", 900, 1200),
			],
			layout: "grid",
		},
		{
			__component: "blocks.video",
			id: 5,
			heading: t(locale, "Video"),
			file: null,
			embedUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
			poster: placeholderMedia("poster", 1920, 1080),
			caption: null,
		},
		{
			__component: "blocks.feature-grid",
			id: 6,
			heading: t(locale, "Features"),
			items: (["material", "clock", "layers"] as const).map((icon, index) => ({
				id: index + 1,
				icon,
				title: t(locale, `Feature ${index + 1}`),
				text: t(locale, "Feature text."),
			})),
		},
		{ __component: "blocks.specs", id: 7, heading: t(locale, "Specs"), items: specs },
		{
			__component: "blocks.steps",
			id: 8,
			heading: t(locale, "Steps"),
			items: [1, 2, 3].map((n) => ({
				id: n,
				title: t(locale, `Step ${n}`),
				body: t(locale, "Step text."),
				media: placeholderMedia(`step-${n}`, 1000, 1000),
			})),
		},
		{
			__component: "blocks.large-heading",
			id: 9,
			above: "“",
			heading: t(locale, "Quote text."),
			below: "Author",
		},
		{
			__component: "blocks.store-cta",
			id: 10,
			heading: t(locale, "Get it"),
			text: t(locale, "CTA text."),
			links: [],
		},
	];
}

/**
 * Published projects in a locale, with every relation, media and component populated like
 * `populate=*` (the mock ignores `fields` and `populate`).
 */
export function projects(locale: Locale): Project[] {
	const all = categories(DEFAULT_LOCALE);
	const allTags = tags(DEFAULT_LOCALE);
	return projectFixtures.flatMap((fixture) => {
		const title = fixture.title[locale];
		if (title === undefined) return [];
		const primaryId =
			fixture.primary === undefined ? fixture.categories[0] : (fixture.primary ?? undefined);
		return [
			{
				...meta(fixture.documentId, locale),
				kind: fixture.kind,
				title,
				slug: fixture.slug,
				excerpt: `[${locale}] Placeholder excerpt.`,
				cover: placeholderMedia(fixture.slug),
				gallery: fixture.details
					? [
							placeholderMedia(`${fixture.slug}-wide`, 1920, 1080),
							placeholderMedia(`${fixture.slug}-square`, 1000, 1000),
							placeholderMedia(`${fixture.slug}-tall`, 900, 1200),
						]
					: [],
				description: fixture.details ? placeholderMarkdown(locale) : null,
				categories: all.filter((category) => fixture.categories.includes(category.documentId)),
				primaryCategory: all.find((category) => category.documentId === primaryId) ?? null,
				tags: allTags.filter((tag) => fixture.tags?.includes(tag.documentId)),
				storeLinks: fixture.details
					? [
							{ id: 1, platform: "own-store", url: "https://example.com/store/item", label: null },
							{
								id: 2,
								platform: "printables",
								url: "https://example.com/printables/item",
								label: null,
							},
						]
					: [],
				specs: fixture.details
					? [
							{ id: 1, label: `[${locale}] Material`, value: "PLA" },
							{ id: 2, label: `[${locale}] Print time`, value: "4 h" },
						]
					: [],
				sortIndex: fixture.sortIndex,
				body: fixture.kind === "halo" ? haloBody(locale) : [],
			},
		];
	});
}

export function global(locale: Locale): Global {
	return {
		...meta("global", locale),
		siteName: "Gerhat Manufacturing",
		tagline: `[${locale}] Tagline`,
		logo: null,
		contact: {
			id: 1,
			email: "hello@example.com",
			phone: null,
			address: null,
			companyId: null,
			vatId: null,
		},
		socials: [
			{ id: 1, platform: "instagram", url: "https://example.com/instagram" },
			{ id: 2, platform: "printables", url: "https://example.com/printables" },
		],
	};
}

/** Documents of a fixture function in the given order; unknown or unpublished ones are left out. */
function inOrder<T extends { documentId: string }>(items: T[], documentIds: string[]): T[] {
	return documentIds.flatMap((id) => items.filter((item) => item.documentId === id));
}

/**
 * The Home single type. Featured categories are read from the default locale, so they include
 * one without a Czech translation (left out on the Czech page). Project lanes are localized with
 * the blocks: each locale's lanes hold that locale's designs, as Strapi's admin picks them.
 */
export function home(locale: Locale): Home {
	return {
		...meta("home", locale),
		hero: {
			id: 1,
			heading: t(locale, "Home hero heading"),
			text: t(locale, "Home hero text."),
			media: placeholderMedia("home-hero", 1920, 1080),
			ctaLabel: t(locale, "Hero action"),
			ctaUrl: `/${locale}/category/category-a`,
		},
		featuredCategories: inOrder(categories(DEFAULT_LOCALE), ["cat-d", "cat-b1", "cat-a", "cat-b"]),
		blocks: [
			{
				__component: "blocks.project-lane",
				id: 1,
				heading: t(locale, "Featured designs"),
				// More than fit a row, and more than the four a phone shows.
				projects: inOrder(projects(locale), [
					"proj-halo",
					"proj-7",
					"proj-2",
					"proj-1",
					"proj-3",
					"proj-4",
					"proj-5",
				]),
			},
			{
				__component: "blocks.project-lane",
				id: 2,
				heading: t(locale, "New designs"),
				projects: inOrder(projects(locale), ["proj-6", "proj-5"]),
			},
			{ __component: "blocks.rich-text", id: 3, body: placeholderMarkdown(locale) },
		],
		seo: null,
	};
}

/** The About single type: a title and a few blocks. */
export function about(locale: Locale): About {
	return {
		...meta("about", locale),
		title: t(locale, "About"),
		blocks: haloBody(locale).slice(0, 3),
		seo: null,
	};
}

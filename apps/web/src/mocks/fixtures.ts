import {
	type Category,
	DEFAULT_LOCALE,
	type Global,
	type Locale,
	type Media,
	type Project,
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
				description: null,
				order: fixture.order,
				showInMenu: fixture.showInMenu,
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

interface ProjectFixture {
	documentId: string;
	slug: string;
	kind: Project["kind"];
	categories: string[];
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
		kind: "standard",
		categories: ["cat-a1"],
		sortIndex: 2,
		title: both("Standard project 1"),
	},
	{
		documentId: "proj-2",
		slug: "standard-project-2",
		kind: "standard",
		categories: ["cat-a1", "cat-b1"],
		sortIndex: 1,
		title: both("Standard project 2"),
	},
	{
		documentId: "proj-3",
		slug: "standard-project-3",
		kind: "standard",
		categories: ["cat-a2a"],
		sortIndex: 3,
		title: both("Standard project 3"),
	},
	{
		documentId: "proj-4",
		slug: "standard-project-4",
		kind: "standard",
		categories: ["cat-a2"],
		sortIndex: null,
		title: both("Standard project 4"),
	},
	{
		documentId: "proj-5",
		slug: "standard-project-5",
		kind: "standard",
		categories: ["cat-b1"],
		sortIndex: 5,
		title: both("Standard project 5"),
	},
	{
		documentId: "proj-6",
		slug: "standard-project-6",
		kind: "standard",
		categories: ["cat-b"],
		sortIndex: 10,
		title: both("Standard project 6"),
	},
	{
		documentId: "proj-halo",
		slug: "halo-project",
		kind: "halo",
		categories: ["cat-a", "cat-b1"],
		sortIndex: 0,
		title: both("Halo project"),
	},
	{
		documentId: "proj-7",
		slug: "standard-project-7",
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

/** Published projects in a locale, with `cover` and `categories` populated. */
export function projects(locale: Locale): Project[] {
	const all = categories(DEFAULT_LOCALE);
	return projectFixtures.flatMap((fixture) => {
		const title = fixture.title[locale];
		if (title === undefined) return [];
		return [
			{
				...meta(fixture.documentId, locale),
				kind: fixture.kind,
				title,
				slug: fixture.slug,
				excerpt: `[${locale}] Placeholder excerpt.`,
				cover: placeholderMedia(fixture.slug),
				description: null,
				categories: all.filter((category) => fixture.categories.includes(category.documentId)),
				sortIndex: fixture.sortIndex,
				featured: false,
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

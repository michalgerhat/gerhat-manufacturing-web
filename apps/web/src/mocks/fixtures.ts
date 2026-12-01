import type { Category, Global, Locale } from "@gerhat/cms-types";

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

import {
	type About,
	type Category,
	DEFAULT_LOCALE,
	type Design,
	type Global,
	type Home,
	type Locale,
	type Media,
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
				seo: seoFixture(fixture.documentId, locale),
			},
		];
	});
}

/** When the placeholder files were "uploaded"; versions their URLs like real media. */
const PLACEHOLDER_UPDATED_AT = "2026-01-01T00:00:00.000Z";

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
		updatedAt: PLACEHOLDER_UPDATED_AT,
	};
}

/**
 * A raster image as Strapi describes a JPEG upload, with a `large` format: what link previews
 * use (they skip SVGs). Its URL is relative like the local upload provider's; nothing serves it,
 * so it is only for meta tags, never rendered.
 */
export function placeholderPhoto(name: string): Media {
	return {
		id: 0,
		documentId: `media-${name}`,
		name: `${name}.jpg`,
		alternativeText: `Placeholder ${name}`,
		caption: null,
		url: `/uploads/${name}.jpg`,
		mime: "image/jpeg",
		width: 2400,
		height: 1260,
		size: 400_000,
		formats: {
			large: {
				url: `/uploads/large_${name}.jpg`,
				width: 1000,
				height: 525,
				mime: "image/jpeg",
				size: 90_000,
			},
		},
		updatedAt: PLACEHOLDER_UPDATED_AT,
	};
}

/** SEO overrides on a few documents: one with its own title, description and image, one noindex. */
function seoFixture(documentId: string, locale: Locale): Design["seo"] {
	if (documentId === "proj-2" || documentId === "cat-a2a") {
		return {
			id: 1,
			metaTitle: `[${locale}] SEO title`,
			metaDescription: `[${locale}] SEO description.`,
			ogImage: placeholderPhoto(`share-${documentId}`),
			noindex: false,
		};
	}
	if (documentId === "proj-6" || documentId === "cat-c") {
		return { id: 1, metaTitle: null, metaDescription: null, ogImage: null, noindex: true };
	}
	return null;
}

interface TagFixture {
	documentId: string;
	slug: string;
	name: Partial<Record<Locale, string>>;
}

const tagFixtures: TagFixture[] = [
	{ documentId: "tag-1", slug: "tag-1", name: { en: "[en] Tag 1", cs: "[cs] Tag 1" } },
	{ documentId: "tag-2", slug: "tag-2", name: { en: "[en] Screws", cs: "[cs] Šroubky" } },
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

interface DesignFixture {
	documentId: string;
	slug: string;
	kind: Design["kind"];
	categories: string[];
	/** Breadcrumb category; defaults to the first of `categories`. */
	primary?: string | null;
	tags?: string[];
	/** Placeholder gallery, description, specs and store links (the seed's standard designs). */
	details?: boolean;
	/** More gallery images than fit in a row of thumbnails. */
	manyImages?: boolean;
	/** Where a halo design's standard content goes; with `bottom` or `hidden` it has `imageBody`. */
	detailsPosition?: Design["detailsPosition"];
	/** A halo design whose body is split into tabs (`tabsBody`). */
	tabs?: true;
	/** A halo design's own accent colour. */
	accentColor?: string;
	/** Related designs picked by hand (document ids, in order). */
	related?: string[];
	/** The owner turned the related designs off. */
	noRelated?: true;
	sortIndex: number | null;
	/** Localized titles; a missing locale means no published translation there. */
	title: Partial<Record<Locale, string>>;
}

const both = (title: string) => ({ en: `[en] ${title}`, cs: `[cs] ${title}` });

const designFixtures: DesignFixture[] = [
	// Mirrors the seed: varied sortIndex (incl. empty), one item in two branches of the tree.
	{
		documentId: "proj-1",
		slug: "standard-design-1",
		tags: ["tag-1", "tag-3"],
		details: true,
		kind: "standard",
		categories: ["cat-a1"],
		sortIndex: 2,
		title: both("Standard design 1"),
	},
	{
		documentId: "proj-2",
		slug: "standard-design-2",
		tags: ["tag-1", "tag-2"],
		details: true,
		kind: "standard",
		categories: ["cat-a1", "cat-b1"],
		sortIndex: 1,
		title: both("Standard design 2"),
	},
	{
		documentId: "proj-3",
		slug: "standard-design-3",
		tags: ["tag-3"],
		// Only one without a Czech translation.
		related: ["proj-7"],
		details: true,
		kind: "standard",
		categories: ["cat-a2a"],
		sortIndex: 3,
		title: both("Standard design 3"),
	},
	{
		documentId: "proj-4",
		slug: "standard-design-4",
		details: true,
		// Itself and one without a Czech translation are left out on the site.
		related: ["proj-halo", "proj-4", "proj-7", "proj-5"],
		kind: "standard",
		categories: ["cat-a2"],
		sortIndex: null,
		title: both("Standard design 4"),
	},
	{
		documentId: "proj-5",
		slug: "standard-design-5",
		noRelated: true,
		tags: ["tag-2"],
		details: true,
		manyImages: true,
		kind: "standard",
		categories: ["cat-b1"],
		sortIndex: 5,
		title: both("Standard design 5"),
	},
	{
		documentId: "proj-6",
		slug: "standard-design-6",
		primary: null,
		kind: "standard",
		categories: ["cat-b"],
		sortIndex: 10,
		title: both("Standard design 6"),
	},
	{
		documentId: "proj-halo",
		slug: "halo-design",
		tags: ["tag-1", "tag-3"],
		details: true,
		// Teal: dark enough to be used as it is.
		accentColor: "#0F766E",
		kind: "halo",
		categories: ["cat-a", "cat-b1"],
		sortIndex: 0,
		title: both("Halo design"),
	},
	{
		documentId: "proj-7",
		slug: "standard-design-7",
		details: true,
		kind: "standard",
		categories: ["cat-a1"],
		sortIndex: null,
		title: { en: "[en] Standard design 7 (not translated)" },
	},
	{
		documentId: "proj-tabs",
		slug: "tabbed-design",
		details: true,
		kind: "halo",
		detailsPosition: "bottom",
		tabs: true,
		// Orange: light enough that text in it is shown darker.
		accentColor: "#EA580C",
		categories: ["cat-b"],
		sortIndex: null,
		title: both("Tabbed design"),
	},
	// Enough items in one category for several pages; numbered titles test numeric collation.
	...Array.from(
		{ length: 30 },
		(_, index): DesignFixture => ({
			documentId: `proj-d${index + 1}`,
			slug: `item-${index + 1}`,
			kind: "standard",
			categories: ["cat-d"],
			sortIndex: null,
			title: both(`Item ${index + 1}`),
			// Two halo designs whose blocks open the page.
			...(index === 28 && { kind: "halo", detailsPosition: "bottom", details: true }),
			...(index === 29 && { kind: "halo", detailsPosition: "hidden", details: true }),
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
 * The halo design's body: every block type once, like the seed's halo design. Localized as a
 * whole, so each locale has its own copy.
 */
export function haloBody(locale: Locale): NonNullable<Design["body"]> {
	const specs = [
		{ id: 1, label: t(locale, "Material"), value: "PLA" },
		{ id: 2, label: t(locale, "Print time"), value: "4 h" },
	];
	return [
		{
			__component: "blocks.hero",
			id: 1,
			anchor: null,
			heading: t(locale, "Hero heading"),
			text: t(locale, "Hero text."),
			media: placeholderMedia("hero", 1920, 1080),
			mediaPosition: "right",
			align: "left",
			ctaLabel: t(locale, "Hero action"),
			ctaUrl: "https://example.com/store/item",
		},
		{ __component: "blocks.rich-text", id: 2, anchor: null, body: placeholderMarkdown(locale) },
		{
			__component: "blocks.media-text",
			id: 3,
			anchor: null,
			heading: t(locale, "Media + text"),
			body: placeholderMarkdown(locale),
			media: [placeholderMedia("media-text", 1000, 1000)],
			mediaPosition: "right",
		},
		{
			__component: "blocks.image",
			id: 11,
			image: placeholderMedia("image", 1920, 1080),
			fullWidth: false,
			anchor: "image",
		},
		{
			__component: "blocks.gallery",
			id: 4,
			anchor: null,
			heading: t(locale, "Gallery"),
			items: [
				placeholderMedia("block-wide", 1920, 1080),
				placeholderMedia("block-square", 1000, 1000),
				placeholderMedia("block-tall", 900, 1200),
			],
			layout: "row",
		},
		{
			__component: "blocks.video",
			id: 5,
			anchor: null,
			heading: t(locale, "Video"),
			file: null,
			embedUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
			orientation: "horizontal",
			poster: placeholderMedia("poster", 1920, 1080),
			caption: null,
		},
		{
			__component: "blocks.feature-grid",
			id: 6,
			anchor: null,
			heading: t(locale, "Features"),
			// Square SVG icons, as the owner uploads them; the last feature has none.
			items: [1, 2, 3].map((n, index) => ({
				id: n,
				icon: n < 3 ? placeholderMedia(`icon-${n}`, 48, 48) : null,
				// The second keeps its own colours.
				tintIcon: n !== 2,
				title: t(locale, `Feature ${index + 1}`),
				text: t(locale, "Feature text."),
			})),
		},
		{ __component: "blocks.specs", id: 7, anchor: null, heading: t(locale, "Specs"), items: specs },
		{
			__component: "blocks.steps",
			id: 8,
			anchor: null,
			heading: t(locale, "Steps"),
			// The last step has an anchor of its own.
			items: [1, 2, 3].map((n) => ({
				id: n,
				title: t(locale, `Step ${n}`),
				body: t(locale, "Step text."),
				media: [placeholderMedia(`step-${n}`, 1000, 1000)],
				anchor: n === 3 ? "last-step" : null,
			})),
		},
		{
			__component: "blocks.large-heading",
			id: 9,
			anchor: null,
			above: "“",
			heading: t(locale, "Quote text."),
			below: "Author",
		},
		{
			__component: "blocks.store-cta",
			id: 10,
			anchor: null,
			heading: t(locale, "Get it"),
			text: t(locale, "CTA text."),
			links: [],
		},
	];
}

/**
 * A body split into tabs, like a design with a build guide: a hero (its button leads to a block in
 * the third tab), a gallery and features above the tabs, then four tabs. The last tab has no
 * anchor of its own, and an empty one is left out.
 */
export function tabsBody(locale: Locale): NonNullable<Design["body"]> {
	const tab = (id: number, label: string, anchor: string | null) =>
		({ __component: "blocks.tab", id, label: t(locale, label), anchor }) as const;
	return [
		{
			__component: "blocks.hero",
			id: 1,
			anchor: null,
			heading: t(locale, "Tabbed design"),
			text: t(locale, "Hero text."),
			media: null,
			mediaPosition: "right",
			align: "center",
			ctaLabel: t(locale, "To assembly"),
			ctaUrl: "#assembly",
		},
		{
			__component: "blocks.gallery",
			id: 2,
			anchor: null,
			heading: null,
			items: [
				placeholderMedia("tabs-wide", 1920, 1080),
				placeholderMedia("tabs-square", 1000, 1000),
			],
			layout: "row",
		},
		{
			__component: "blocks.feature-grid",
			id: 3,
			anchor: null,
			heading: null,
			items: [1, 2, 3].map((n) => ({
				id: n,
				icon: null,
				tintIcon: true,
				title: t(locale, `Feature ${n}`),
				text: t(locale, "Feature text."),
			})),
		},
		tab(4, "Features", "features"),
		{
			__component: "blocks.media-text",
			id: 5,
			anchor: null,
			heading: t(locale, "In detail"),
			body: placeholderMarkdown(locale),
			// A carousel beside the text; the first file, picked again, shows once.
			media: [
				placeholderMedia("tabs-detail", 1000, 1000),
				placeholderMedia("tabs-detail-wide", 1600, 900),
				placeholderMedia("tabs-detail", 1000, 1000),
				placeholderMedia("tabs-detail-tall", 900, 1200),
			],
			mediaPosition: "right",
		},
		tab(6, "Bill of materials", "bill-of-materials"),
		{
			__component: "blocks.specs",
			id: 7,
			anchor: null,
			heading: t(locale, "Parts"),
			items: [
				{ id: 1, label: t(locale, "Screws M3×8"), value: "12" },
				{ id: 2, label: t(locale, "Magnets 6×3"), value: "4" },
			],
		},
		tab(8, "Empty", "empty"),
		tab(9, "Build guide", "build-guide"),
		{
			__component: "blocks.steps",
			id: 10,
			anchor: "assembly",
			heading: t(locale, "Assembly"),
			// The first step has a carousel, the second one image and an anchor.
			items: [1, 2].map((n) => ({
				id: n,
				title: t(locale, `Step ${n}`),
				body: t(locale, "Step text."),
				anchor: n === 2 ? "fit-the-lid" : null,
				media: [
					placeholderMedia(`tabs-step-${n}`, 1000, 1000),
					...(n === 1
						? [
								placeholderMedia("tabs-step-1-b", 1600, 900),
								placeholderMedia("tabs-step-1-c", 900, 1200),
							]
						: []),
				],
			})),
		},
		tab(11, "Resources", null),
		{
			__component: "blocks.rich-text",
			id: 12,
			anchor: null,
			body: `[${t(locale, "Back to the assembly")}](#assembly) · [${t(locale, "Back to the lid")}](#fit-the-lid)`,
		},
	];
}

/**
 * Blocks that open a page: an image across the screen, a hero without a heading whose button leads
 * to the standard content, an image in the page column, a Store CTA with a store that is coming
 * soon, and text with an anchor. None has a heading of its own.
 */
export function imageBody(locale: Locale): NonNullable<Design["body"]> {
	return [
		{
			__component: "blocks.image",
			id: 1,
			image: placeholderMedia("image-full", 1920, 800),
			fullWidth: true,
			anchor: null,
		},
		{
			__component: "blocks.hero",
			id: 2,
			heading: null,
			text: t(locale, "Hero text."),
			media: null,
			mediaPosition: "right",
			align: "left",
			ctaLabel: t(locale, "To details"),
			ctaUrl: "#details",
			anchor: null,
		},
		{
			__component: "blocks.image",
			id: 3,
			image: placeholderMedia("image-contained", 1000, 1000),
			fullWidth: false,
			anchor: "photo",
		},
		{
			__component: "blocks.store-cta",
			id: 4,
			heading: null,
			text: null,
			links: [
				{
					id: 1,
					platform: "coming-soon",
					url: null,
					price: null,
					currency: "CZK",
				},
			],
			anchor: "get",
		},
	];
}

/**
 * Published designs in a locale, with every relation, media and component populated like
 * `populate=*` (the mock ignores `fields` and `populate`).
 */
export function designs(locale: Locale): Design[] {
	const all = categories(DEFAULT_LOCALE);
	const allTags = tags(DEFAULT_LOCALE);
	return designFixtures.flatMap((fixture) => {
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
							...(fixture.manyImages
								? Array.from({ length: 10 }, (_, index) =>
										placeholderMedia(`${fixture.slug}-extra-${index + 1}`, 1200, 900),
									)
								: []),
						]
					: [],
				// Three standard designs have a video above their description: a YouTube one, a vertical
				// YouTube one, and an upload (portrait, with the size the CMS reads from the file).
				video:
					fixture.slug === "standard-design-1"
						? {
								id: 1,
								heading: null,
								file: null,
								embedUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
								anchor: null,
								orientation: "horizontal",
								poster: placeholderMedia("design-video-poster", 1920, 1080),
								caption: t(locale, "Design video caption"),
							}
						: fixture.slug === "standard-design-2"
							? {
									id: 2,
									heading: null,
									file: null,
									embedUrl: "https://www.youtube.com/watch?v=mOFw8Q8zpjs",
									orientation: "vertical",
									poster: null,
									anchor: null,
									caption: t(locale, "Vertical video caption"),
								}
							: fixture.slug === "standard-design-4"
								? {
										id: 3,
										heading: null,
										file: {
											...placeholderMedia("design-clip", 1080, 1920),
											name: "design-clip.mp4",
											url: "https://media.example/design-clip.mp4",
											mime: "video/mp4",
										},
										embedUrl: null,
										anchor: null,
										orientation: "horizontal",
										poster: null,
										caption: t(locale, "Uploaded video caption"),
									}
								: null,
				description: fixture.details ? placeholderMarkdown(locale) : null,
				categories: all.filter((category) => fixture.categories.includes(category.documentId)),
				primaryCategory: all.find((category) => category.documentId === primaryId) ?? null,
				tags: allTags.filter((tag) => fixture.tags?.includes(tag.documentId)),
				storeLinks: fixture.details
					? [
							{
								id: 1,
								platform: "own-store",
								url: "https://example.com/store/item",
								price: 99,
								currency: "CZK",
							},
							{
								id: 2,
								platform: "printables",
								url: "https://example.com/printables/item",
								price: null,
								currency: "CZK",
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
				detailsPosition: fixture.detailsPosition ?? "top",
				accentColor: fixture.accentColor ?? null,
				relatedDesigns: (fixture.related ?? []).flatMap((id) => {
					const related = designFixtures.find((other) => other.documentId === id);
					return related
						? [{ ...meta(related.documentId, DEFAULT_LOCALE), slug: related.slug }]
						: [];
				}) as Design[],
				showRelatedDesigns: !fixture.noRelated,
				body:
					fixture.kind !== "halo"
						? []
						: fixture.tabs
							? tabsBody(locale)
							: fixture.detailsPosition
								? imageBody(locale)
								: haloBody(locale),
				seo: seoFixture(fixture.documentId, locale),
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
			address: `[${locale}] Street 1\n123 45 City`,
			companyId: null,
			vatId: null,
		},
		showFooterCategories: true,
		socials: [
			{ id: 1, platform: "Instagram", url: "https://example.com/instagram" },
			{ id: 2, platform: "Printables", url: "https://example.com/printables" },
		],
		defaultSeo: {
			id: 1,
			metaTitle: null,
			metaDescription: `[${locale}] Default description.`,
			ogImage: placeholderPhoto("share-default"),
			noindex: false,
		},
	};
}

/** Documents of a fixture function in the given order; unknown or unpublished ones are left out. */
function inOrder<T extends { documentId: string }>(items: T[], documentIds: string[]): T[] {
	return documentIds.flatMap((id) => items.filter((item) => item.documentId === id));
}

/**
 * The Home single type. Featured categories are read from the default locale, so they include
 * one without a Czech translation (left out on the Czech page). Design lanes are localized with
 * the blocks: each locale's lanes hold that locale's designs, as Strapi's admin picks them.
 */
export function home(locale: Locale): Home {
	return {
		...meta("home", locale),
		hero: {
			anchor: null,
			id: 1,
			heading: t(locale, "Home hero heading"),
			text: t(locale, "Home hero text."),
			media: placeholderMedia("home-hero", 1920, 1080),
			mediaPosition: "right",
			align: "left",
			ctaLabel: t(locale, "Hero action"),
			ctaUrl: `/${locale}/category/category-a`,
		},
		featuredCategories: inOrder(categories(DEFAULT_LOCALE), ["cat-d", "cat-b1", "cat-a", "cat-b"]),
		blocks: [
			{
				__component: "blocks.design-lane",
				id: 1,
				anchor: null,
				heading: t(locale, "Featured designs"),
				// More than fit a row, and more than the four a phone shows.
				designs: inOrder(designs(locale), [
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
				__component: "blocks.design-lane",
				id: 2,
				anchor: null,
				heading: t(locale, "New designs"),
				designs: inOrder(designs(locale), ["proj-6", "proj-5"]),
			},
			{
				__component: "blocks.rich-design-lane",
				id: 4,
				anchor: null,
				heading: t(locale, "Rich lane heading"),
				text: t(locale, "Rich lane text."),
				mediaPosition: "left",
				media: placeholderMedia("rich-lane", 1600, 1200),
				designs: inOrder(designs(locale), [
					"proj-1",
					"proj-2",
					"proj-3",
					"proj-4",
					"proj-5",
					"proj-6",
				]),
				ctaLabel: t(locale, "Rich lane action"),
				ctaUrl: `/${locale}/category/category-a`,
			},
			{
				__component: "blocks.rich-design-lane",
				id: 5,
				anchor: null,
				heading: t(locale, "Rich lane, media right"),
				text: null,
				mediaPosition: "right",
				media: placeholderMedia("rich-lane-right", 1600, 1200),
				designs: inOrder(designs(locale), ["proj-6", "proj-5", "proj-4", "proj-3", "proj-2"]),
				ctaLabel: null,
				ctaUrl: null,
			},
			{ __component: "blocks.rich-text", id: 3, anchor: null, body: placeholderMarkdown(locale) },
		],
		seo: null,
	};
}

/** The About single type: a title and a few blocks. */
export function about(locale: Locale): About {
	return {
		...meta("about", locale),
		title: t(locale, "About"),
		// The first three are a hero, text and media + text, which About has too (it has no Tab).
		blocks: haloBody(locale).slice(0, 3) as NonNullable<About["blocks"]>,
		seo: null,
	};
}

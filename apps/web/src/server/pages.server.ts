import type { About, Category, Home, Media } from "@gerhat/cms-types";
import { type Block, type BlockOptions, toBlocks } from "#/lib/blocks";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type ImageData, imageData } from "#/lib/media";
import { type PageSeo, type RawSeo, type ShareImage, shareImage } from "#/lib/seo";
import { cached } from "./cache.server";
import {
	loadCategoryNames,
	loadDesignIndex,
	loadDesignTexts,
	toCard,
	withTexts,
} from "./catalog.server";
import { CmsError, cmsGetSingle, cmsMediaUrl } from "./cms.server";
import { blocksPopulate } from "./design.server";
import { indexableSingleLocales } from "./indexable.server";
import { seoPopulate, toSeo } from "./seo.server";

const TTL_MS = 60_000;

const coverFields = ["url", "width", "height", "alternativeText", "formats"];

export type { PageSeo };

/** Maps a single type's blocks, logging the ones left out with where they came from. */
function mapBlocks(
	raw: Parameters<typeof toBlocks>[0],
	source: string,
	options: Pick<BlockOptions, "resolveDesigns"> = {},
): Block[] {
	return toBlocks(raw, {
		...options,
		resolve: cmsMediaUrl,
		onSkip: (component, reason) => console.warn(`${source}: skipped ${component}: ${reason}`),
	});
}

/**
 * Home's blocks: every design block, plus design lanes (plain and rich) with their designs'
 * documentIds. A lane is localized with the rest of the blocks, so each locale picks its own designs.
 */
const homeBlocksPopulate = {
	on: {
		...blocksPopulate.on,
		"blocks.design-lane": { populate: { designs: { fields: ["slug"] } } },
		"blocks.rich-design-lane": {
			populate: {
				designs: { fields: ["slug"] },
				media: { fields: [...coverFields, "mime"] },
			},
		},
	},
};

export interface CategoryCardData {
	slug: string;
	name: string;
	image: ImageData | null;
}

interface SharedHome {
	featuredCategories?: (Pick<Category, "documentId" | "slug"> & {
		cover?: Pick<Media, "url" | "width" | "height" | "alternativeText" | "formats"> | null;
	})[];
}

/** The Home relations (featured categories, in the CMS's order), from the default locale. */
function loadSharedHome(): Promise<SharedHome | null> {
	return cached("home:shared", TTL_MS, () =>
		cmsGetSingle<SharedHome>("/home", {
			locale: DEFAULT_LOCALE,
			populate: {
				featuredCategories: { fields: ["slug"], populate: { cover: { fields: coverFields } } },
			},
		}),
	);
}

type LocalizedHome = Pick<Home, "hero" | "blocks"> & { seo?: RawSeo };

/**
 * The Home's localized fields. A CMS that doesn't have the rich design lane yet (the web
 * deployed before it) rejects its populate with a 400: then the home loads without rich lanes,
 * which that CMS can't hold anyway, rather than failing.
 */
async function loadLocalizedHome(locale: Locale): Promise<LocalizedHome | null> {
	const load = (blocks: typeof homeBlocksPopulate) =>
		cmsGetSingle<LocalizedHome>("/home", {
			locale,
			populate: {
				hero: { populate: { media: { fields: [...coverFields, "mime"] } } },
				blocks,
				seo: seoPopulate,
			},
		});
	try {
		return await load(homeBlocksPopulate);
	} catch (error) {
		if (!(error instanceof CmsError) || error.status !== 400) throw error;
		const { "blocks.rich-design-lane": _, ...on } = homeBlocksPopulate.on;
		// Another bad query fails again without the lane: then the first error is the one to see.
		const home = await load({ on } as typeof homeBlocksPopulate).catch(() => {
			throw error;
		});
		console.warn(`Home (${locale}): the CMS rejected the rich design lane; loaded without it`);
		return home;
	}
}

export interface HomePageData {
	/** The hero, whose heading is the page's `h1`; `null` without one (the site name is used). */
	hero: Extract<Block, { type: "hero" }> | null;
	/** Featured categories translated to the locale, in the CMS's order. */
	featuredCategories: CategoryCardData[];
	blocks: Block[];
	seo: PageSeo;
	/** The hero image as a link-preview fallback. */
	shareImage: ShareImage | null;
	/** Locales whose home search engines may index, for `hreflang` alternates. */
	alternateLocales: Locale[];
}

/**
 * The home page: the localized hero, blocks (with design lanes) and SEO, and the featured
 * categories from the default locale's relations. Without a published Home it is an empty page that still
 * renders (the route shows the site name).
 */
export function loadHomePage(locale: Locale): Promise<HomePageData> {
	return cached(`home:page:${locale}`, TTL_MS, async () => {
		const [shared, localized, index, texts, categoryNames, alternateLocales] = await Promise.all([
			loadSharedHome(),
			loadLocalizedHome(locale),
			loadDesignIndex(),
			loadDesignTexts(locale),
			loadCategoryNames(locale),
			indexableSingleLocales("home"),
		]);

		// Lane designs: published, translated to the locale, in the lane's order.
		const listing = new Map(withTexts(index, texts).map((design) => [design.documentId, design]));
		const resolveDesigns = (documentIds: string[]) =>
			documentIds.flatMap((documentId) => {
				const design = listing.get(documentId);
				return design ? [toCard(design)] : [];
			});
		const featuredCategories = (shared?.featuredCategories ?? []).flatMap((category) => {
			const name = categoryNames.get(category.documentId);
			if (name === undefined) return [];
			return [
				{
					slug: category.slug,
					name,
					image: category.cover ? imageData(category.cover, cmsMediaUrl) : null,
				},
			];
		});

		const source = `Home (${locale})`;
		const [hero] = localized?.hero
			? mapBlocks([{ __component: "blocks.hero", ...localized.hero }], `${source} hero`)
			: [];
		return {
			hero: hero?.type === "hero" ? hero : null,
			featuredCategories,
			blocks: mapBlocks(localized?.blocks, source, { resolveDesigns }),
			seo: toSeo(localized?.seo),
			// Without an image of its own, a link to the home page previews with the hero image.
			shareImage: shareImage(localized?.hero?.media, cmsMediaUrl),
			alternateLocales,
		};
	});
}

type LocalizedAbout = Pick<About, "title" | "blocks"> & { seo?: RawSeo };

export interface AboutPageData {
	title: string;
	blocks: Block[];
	seo: PageSeo;
	/** Locales the page is published in, for the language switcher. */
	availableLocales: Locale[];
	/** Of those, the ones search engines may index, for `hreflang` alternates. */
	alternateLocales: Locale[];
}

/** An About translation can render only with a title (Strapi's `required` accepts blanks). */
export const hasTitle = (about: Pick<About, "title"> | null): about is Pick<About, "title"> =>
	Boolean(about?.title?.trim());

/**
 * Locales the About page can render in (for the footer link and the switcher). A failed request
 * is logged and counts as unpublished, so the optional page never breaks the site's layout.
 */
export function loadAboutLocales(): Promise<Locale[]> {
	return cached("about:locales", TTL_MS, async () => {
		const found = await Promise.all(
			LOCALES.map(async (locale) => {
				try {
					const about = await cmsGetSingle<Pick<About, "title">>("/about", {
						locale,
						fields: ["title"],
					});
					return hasTitle(about) ? [locale] : [];
				} catch (error) {
					console.warn(`About (${locale}): availability check failed`, error);
					return [];
				}
			}),
		);
		return found.flat();
	});
}

type AboutContent = Omit<AboutPageData, "availableLocales" | "alternateLocales">;

/** The About page's content in a locale, or `null` without a translation that can render. */
function loadAboutContent(locale: Locale): Promise<AboutContent | null> {
	return cached(`about:page:${locale}`, TTL_MS, async () => {
		const about = await cmsGetSingle<LocalizedAbout>("/about", {
			locale,
			fields: ["title"],
			populate: { blocks: blocksPopulate, seo: seoPopulate },
		});
		if (!hasTitle(about)) return null;
		return {
			title: about.title.trim(),
			blocks: mapBlocks(about.blocks, `About (${locale})`),
			seo: toSeo(about.seo),
		};
	});
}

/** The About page in a locale, or `null` without a published translation. */
export async function loadAboutPage(locale: Locale): Promise<AboutPageData | null> {
	const [content, availableLocales] = await Promise.all([
		loadAboutContent(locale),
		loadAboutLocales(),
	]);
	if (!content) return null;
	return {
		...content,
		availableLocales,
		alternateLocales: await indexableSingleLocales("about", availableLocales),
	};
}

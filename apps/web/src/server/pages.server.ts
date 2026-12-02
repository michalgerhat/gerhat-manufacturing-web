import type { About, Category, Home, Media, SharedSeo } from "@gerhat/cms-types";
import { type Block, type BlockOptions, toBlocks } from "#/lib/blocks";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type ImageData, imageData } from "#/lib/media";
import { cached } from "./cache.server";
import {
	loadCategoryNames,
	loadProjectIndex,
	loadProjectTexts,
	toCard,
	withTexts,
} from "./catalog.server";
import { cmsGetSingle, cmsMediaUrl } from "./cms.server";
import { blocksPopulate } from "./project.server";

const TTL_MS = 60_000;

const coverFields = ["url", "width", "height", "alternativeText", "formats"];

type Seo = Pick<SharedSeo, "metaTitle" | "metaDescription">;

export interface PageSeo {
	metaTitle: string | null;
	metaDescription: string | null;
}

const toSeo = (seo: Seo | null | undefined): PageSeo => ({
	metaTitle: seo?.metaTitle?.trim() || null,
	metaDescription: seo?.metaDescription?.trim() || null,
});

/** Maps a single type's blocks, logging the ones left out with where they came from. */
function mapBlocks(
	raw: Parameters<typeof toBlocks>[0],
	source: string,
	options: Pick<BlockOptions, "resolveProjects"> = {},
): Block[] {
	return toBlocks(raw, {
		...options,
		resolve: cmsMediaUrl,
		onSkip: (component, reason) => console.warn(`${source}: skipped ${component}: ${reason}`),
	});
}

/**
 * Home's blocks: every project block, plus project lanes with their designs' documentIds. A lane
 * is localized with the rest of the blocks, so each locale picks its own designs.
 */
const homeBlocksPopulate = {
	on: {
		...blocksPopulate.on,
		"blocks.project-lane": { populate: { projects: { fields: ["slug"] } } },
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

type LocalizedHome = Pick<Home, "hero" | "blocks"> & { seo?: Seo | null };

export interface HomePageData {
	/** The hero, whose heading is the page's `h1`; `null` without one (the site name is used). */
	hero: Extract<Block, { type: "hero" }> | null;
	/** Featured categories translated to the locale, in the CMS's order. */
	featuredCategories: CategoryCardData[];
	blocks: Block[];
	seo: PageSeo;
}

/**
 * The home page: the localized hero, blocks (with project lanes) and SEO, and the featured
 * categories from the default locale's relations. Without a published Home it is an empty page that still
 * renders (the route shows the site name).
 */
export function loadHomePage(locale: Locale): Promise<HomePageData> {
	return cached(`home:page:${locale}`, TTL_MS, async () => {
		const [shared, localized, index, texts, categoryNames] = await Promise.all([
			loadSharedHome(),
			cmsGetSingle<LocalizedHome>("/home", {
				locale,
				populate: {
					hero: { populate: { media: { fields: [...coverFields, "mime"] } } },
					blocks: homeBlocksPopulate,
					seo: { fields: ["metaTitle", "metaDescription"] },
				},
			}),
			loadProjectIndex(),
			loadProjectTexts(locale),
			loadCategoryNames(locale),
		]);

		// Lane designs: published, translated to the locale, in the lane's order.
		const listing = new Map(
			withTexts(index, texts).map((project) => [project.documentId, project]),
		);
		const resolveProjects = (documentIds: string[]) =>
			documentIds.flatMap((documentId) => {
				const project = listing.get(documentId);
				return project ? [toCard(project)] : [];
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
			blocks: mapBlocks(localized?.blocks, source, { resolveProjects }),
			seo: toSeo(localized?.seo),
		};
	});
}

type LocalizedAbout = Pick<About, "title" | "blocks"> & { seo?: Seo | null };

export interface AboutPageData {
	title: string;
	blocks: Block[];
	seo: PageSeo;
	/** Locales the page is published in, for the language switcher. */
	availableLocales: Locale[];
}

/** An About translation can render only with a title (Strapi's `required` accepts blanks). */
const hasTitle = (about: Pick<About, "title"> | null): about is Pick<About, "title"> =>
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

type AboutContent = Omit<AboutPageData, "availableLocales">;

/** The About page's content in a locale, or `null` without a translation that can render. */
function loadAboutContent(locale: Locale): Promise<AboutContent | null> {
	return cached(`about:page:${locale}`, TTL_MS, async () => {
		const about = await cmsGetSingle<LocalizedAbout>("/about", {
			locale,
			fields: ["title"],
			populate: { blocks: blocksPopulate, seo: { fields: ["metaTitle", "metaDescription"] } },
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
	return content && { ...content, availableLocales };
}

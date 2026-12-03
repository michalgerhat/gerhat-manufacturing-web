import type { Design, Media, SharedSpec, SharedStoreLink, Tag } from "@gerhat/cms-types";
import { type Block, toBlocks } from "#/lib/blocks";
import { ancestorsOf, relatedTo, sortListing } from "#/lib/catalog";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type GalleryItem, galleryItems } from "#/lib/media";
import { type PageSeo, type RawSeo, type ShareImage, shareImage } from "#/lib/seo";
import { type StoreLink, storeLinks } from "#/lib/store-links";
import { cached } from "./cache.server";
import {
	type CategoryLink,
	type DesignCardData,
	loadCategoryNames,
	loadCategoryStructure,
	loadDesignIndex,
	loadDesignTexts,
	loadTagNames,
	toCard,
	withTexts,
} from "./catalog.server";
import { cmsGetSingle, cmsMediaUrl } from "./cms.server";
import { indexableLocales } from "./indexable.server";
import { markdownSummary, seoPopulate, toSeo } from "./seo.server";

const TTL_MS = 60_000;
const RELATED_LIMIT = 4;

const mediaFields = ["url", "mime", "width", "height", "alternativeText", "formats"];

type MediaFields = Pick<
	Media,
	"documentId" | "url" | "mime" | "width" | "height" | "alternativeText" | "formats"
>;

interface SharedDesign {
	kind: Design["kind"];
	cover?: MediaFields | null;
	gallery?: MediaFields[];
	tags?: Pick<Tag, "documentId">[];
}

/** Shared fields, media and relations of a design, from the default locale (see CLAUDE.md). */
function loadSharedDesign(documentId: string): Promise<SharedDesign | null> {
	return cached(`design:shared:${documentId}`, TTL_MS, () =>
		cmsGetSingle<SharedDesign>(`/designs/${encodeURIComponent(documentId)}`, {
			locale: DEFAULT_LOCALE,
			fields: ["kind"],
			populate: {
				cover: { fields: mediaFields },
				gallery: { fields: mediaFields },
				tags: { fields: ["slug"] },
			},
		}),
	);
}

type LocalizedDesign = Pick<Design, "title" | "excerpt" | "description" | "body" | "video"> & {
	specs?: Pick<SharedSpec, "label" | "value">[];
	/** Localized for their labels (a store's name in the language). */
	storeLinks?: Pick<SharedStoreLink, "platform" | "url" | "label">[];
	seo?: RawSeo;
};

const media = { fields: mediaFields };

/**
 * What each block of a dynamic zone needs: its own fields, plus its media and components (one
 * level deeper for the steps' media). Every block type is listed, or Strapi would leave it out.
 */
export const blocksPopulate = {
	on: {
		"blocks.hero": { populate: { media } },
		"blocks.rich-text": { populate: "*" },
		"blocks.media-text": { populate: { media } },
		"blocks.gallery": { populate: { items: media } },
		"blocks.video": { populate: { file: media, poster: media } },
		"blocks.feature-grid": { populate: "*" },
		"blocks.specs": { populate: "*" },
		"blocks.store-cta": { populate: "*" },
		"blocks.large-heading": { populate: "*" },
		"blocks.steps": { populate: { items: { populate: { media } } } },
	},
};

/**
 * Localized text and body blocks of a design, or `null` without a published translation in the
 * locale. The body is localized as a whole (blocks and their media), so it comes from `locale`.
 */
function loadLocalizedDesign(documentId: string, locale: Locale) {
	return cached(`design:text:${documentId}:${locale}`, TTL_MS, () =>
		cmsGetSingle<LocalizedDesign>(`/designs/${encodeURIComponent(documentId)}`, {
			locale,
			fields: ["title", "excerpt", "description"],
			populate: {
				specs: true,
				storeLinks: true,
				seo: seoPopulate,
				video: { populate: { file: media, poster: media } },
				body: blocksPopulate,
			},
		}),
	);
}

export type { StoreLink };

export interface DesignPageData {
	slug: string;
	kind: Design["kind"];
	title: string;
	excerpt: string | null;
	/** Localized Markdown. */
	description: string | null;
	/** The cover first, then the gallery, each file once. */
	gallery: GalleryItem[];
	storeLinks: StoreLink[];
	specs: { label: string; value: string }[];
	/** Tag names in the locale; untranslated tags are left out. */
	tags: string[];
	/** The primary category and its ancestors, top level first; untranslated ones are left out. */
	categories: CategoryLink[];
	related: DesignCardData[];
	/**
	 * A halo design's blocks, in the locale. Empty for standard designs, and for a halo design
	 * without a block that can render, which then uses the standard template.
	 */
	blocks: Block[];
	/**
	 * The optional video above the description (uploaded file or YouTube/Vimeo), in the locale.
	 * Shown with the standard template only; halo designs place videos as blocks.
	 */
	video: Extract<Block, { type: "video" }> | null;
	/** The description as a short plain-text meta description, for designs without an excerpt. */
	summary: string | null;
	seo: PageSeo;
	/** The cover (else the first gallery image) as a link-preview fallback. */
	shareImage: ShareImage | null;
	/** Locales the design is published in, for the language switcher. */
	availableLocales: Locale[];
	/** Of those, the ones search engines may index, for `hreflang` alternates. */
	alternateLocales: Locale[];
	/** The breadcrumb category's slug trail from the top level, for the header highlight. */
	activeCategories: string[];
}

/**
 * Everything the design page shows. `null` when no published design has the slug, or it has no
 * translation in the locale. Relations and media come from the default locale, text from `locale`.
 */
export async function loadDesignPage({
	locale,
	slug,
}: {
	locale: Locale;
	slug: string;
}): Promise<DesignPageData | null> {
	const index = await loadDesignIndex();
	const entry = index.find((design) => design.slug === slug);
	if (!entry) return null;

	const [shared, localized, textsByLocale, structure, categoryNames, tagNames] = await Promise.all([
		loadSharedDesign(entry.documentId),
		loadLocalizedDesign(entry.documentId, locale),
		Promise.all(LOCALES.map(async (l) => [l, await loadDesignTexts(l)] as const)),
		loadCategoryStructure(),
		loadCategoryNames(locale),
		loadTagNames(locale),
	]);
	if (!shared || !localized) return null;
	const texts = new Map(textsByLocale).get(locale) ?? new Map();

	// The breadcrumb follows the primary category, or the first known category when it has none
	// (or the cached structure doesn't know it yet).
	const breadcrumbCategory = [entry.primaryCategoryId, ...entry.categoryIds]
		.map((id) => structure.find((category) => category.documentId === id))
		.find((category) => category !== undefined);
	const trail = breadcrumbCategory
		? [...ancestorsOf(structure, breadcrumbCategory.documentId), breadcrumbCategory]
		: [];

	const listing = sortListing(withTexts(index, texts), undefined, locale);
	const links = storeLinks(localized.storeLinks);
	// Mapped once per cache period, so a broken block is logged then rather than on every view.
	const onSkip = (component: string, reason: string) =>
		console.warn(`Design ${entry.slug} (${locale}): skipped ${component}: ${reason}`);
	const [blocks, video] = await cached(
		`design:blocks:${entry.documentId}:${locale}`,
		TTL_MS,
		async () => {
			const body =
				shared.kind === "halo"
					? toBlocks(localized.body, { resolve: cmsMediaUrl, fallbackStoreLinks: links, onSkip })
					: [];
			const [mapped] = localized.video
				? toBlocks([{ __component: "blocks.video", ...localized.video }], {
						resolve: cmsMediaUrl,
						onSkip,
					})
				: [];
			return [body, mapped?.type === "video" ? mapped : null] as const;
		},
	);
	const availableLocales = textsByLocale
		.filter(([, localeTexts]) => localeTexts.has(entry.documentId))
		.map(([l]) => l);

	return {
		slug: entry.slug,
		kind: shared.kind,
		title: localized.title,
		excerpt: localized.excerpt,
		description: localized.description?.trim() || null,
		gallery: galleryItems(
			[...(shared.cover ? [shared.cover] : []), ...(shared.gallery ?? [])],
			cmsMediaUrl,
		),
		storeLinks: links,
		specs: (localized.specs ?? []).map(({ label, value }) => ({ label, value })),
		tags: (shared.tags ?? []).flatMap((tag) => {
			const name = tagNames.get(tag.documentId);
			return name === undefined ? [] : [name];
		}),
		categories: trail.flatMap((category) => {
			const name = categoryNames.get(category.documentId);
			return name === undefined ? [] : [{ slug: category.slug, name }];
		}),
		related: relatedTo(listing, entry, RELATED_LIMIT).map(toCard),
		blocks,
		video: blocks.length === 0 ? video : null,
		summary: markdownSummary(localized.description),
		seo: toSeo(localized.seo),
		shareImage:
			[shared.cover, ...(shared.gallery ?? [])]
				.map((file) => shareImage(file, cmsMediaUrl))
				.find((image) => image !== null) ?? null,
		availableLocales,
		alternateLocales: await indexableLocales("designs", entry.documentId, availableLocales),
		activeCategories: trail.map((category) => category.slug),
	};
}

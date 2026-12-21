import type { Design, Media, SharedSpec, Tag } from "@gerhat/cms-types";
import { type AccentTheme, accentTheme } from "#/lib/accent";
import { type Block, type DesignTab, splitTabs, toBlocks } from "#/lib/blocks";
import { ancestorsOf, relatedTo, sortListing } from "#/lib/catalog";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type GalleryItem, galleryItems } from "#/lib/media";
import { type PageSeo, type RawSeo, type ShareImage, shareImage } from "#/lib/seo";
import { type CmsStoreLink, type StoreLink, storeLinks } from "#/lib/store-links";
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
import { CmsError, cmsGetSingle, cmsMediaUrl, MEDIA_FIELDS } from "./cms.server";
import { indexableLocales } from "./indexable.server";
import { markdownSummary, seoPopulate, toSeo } from "./seo.server";

const TTL_MS = 60_000;
const RELATED_LIMIT = 4;

type MediaFields = Pick<
	Media,
	"documentId" | "url" | "mime" | "width" | "height" | "alternativeText" | "formats" | "updatedAt"
>;

interface SharedDesign {
	kind: Design["kind"];
	/** Absent from a CMS that doesn't have the field yet. */
	detailsPosition?: Design["detailsPosition"];
	/** Absent from a CMS that doesn't have the field yet. */
	accentColor?: Design["accentColor"];
	cover?: MediaFields | null;
	gallery?: MediaFields[];
	storeLinks?: CmsStoreLink[];
	tags?: Pick<Tag, "documentId">[];
	/** Designs the owner picked as related, in their order (published ones only). */
	relatedDesigns?: Pick<Design, "documentId">[];
	/** Absent from a CMS that doesn't have the field yet: then they show. */
	showRelatedDesigns?: Design["showRelatedDesigns"];
}

/**
 * Shared fields, media and relations of a design, from the default locale (see CLAUDE.md). A CMS
 * deployed after the web rejects the populate of a relation it doesn't have yet (related designs)
 * with a 400: then the design loads without it.
 */
function loadSharedDesign(documentId: string): Promise<SharedDesign | null> {
	const load = (related: boolean) =>
		cmsGetSingle<SharedDesign>(`/designs/${encodeURIComponent(documentId)}`, {
			locale: DEFAULT_LOCALE,
			// No `fields`: a CMS deployed after the web would reject one it doesn't have yet.
			populate: {
				cover: { fields: MEDIA_FIELDS },
				gallery: { fields: MEDIA_FIELDS },
				storeLinks: true,
				tags: { fields: ["slug"] },
				...(related && { relatedDesigns: { fields: ["slug"] } }),
			},
		});
	return cached(`design:shared:${documentId}`, TTL_MS, async () => {
		try {
			return await load(true);
		} catch (error) {
			if (!(error instanceof CmsError) || error.status !== 400) throw error;
			const design = await load(false).catch(() => {
				throw error;
			});
			console.warn(`Design ${documentId}: the CMS rejected related designs; loaded without them`);
			return design;
		}
	});
}

type LocalizedDesign = Pick<Design, "title" | "excerpt" | "description" | "body" | "video"> & {
	specs?: Pick<SharedSpec, "label" | "value">[];
	seo?: RawSeo;
};

const media = { fields: MEDIA_FIELDS };

/**
 * What each block of a dynamic zone needs: its own fields, plus its media and components (one
 * level deeper for the steps' media and the features' icons). Every block type is listed, or Strapi
 * would leave it out.
 */
export const blocksPopulate = {
	on: {
		"blocks.hero": { populate: { media } },
		"blocks.rich-text": { populate: "*" },
		"blocks.media-text": { populate: { media, moreMedia: media } },
		"blocks.image": { populate: { image: media } },
		"blocks.gallery": { populate: { items: media } },
		"blocks.video": { populate: { file: media, poster: media } },
		"blocks.feature-grid": { populate: { items: { populate: { icon: media } } } },
		"blocks.specs": { populate: "*" },
		"blocks.store-cta": { populate: "*" },
		"blocks.large-heading": { populate: "*" },
		"blocks.steps": { populate: { items: { populate: { media, moreMedia: media } } } },
	},
};

/**
 * Loads a page with its blocks. A CMS that doesn't have the newest fields yet (the web deployed
 * before it) rejects their populate with a 400: then the page loads without the Image and Tab
 * blocks, without the more media of Media + text and steps, and with features' icons unpopulated
 * (that CMS has only their old names, which the site ignores), rather than failing.
 */
export async function withBlocks<P extends { on: typeof blocksPopulate.on }, T>(
	populate: P,
	source: string,
	load: (populate: P) => Promise<T>,
): Promise<T> {
	try {
		return await load(populate);
	} catch (error) {
		if (!(error instanceof CmsError) || error.status !== 400) throw error;
		const {
			"blocks.image": _image,
			"blocks.tab": _tab,
			...rest
		} = populate.on as P["on"] & { "blocks.tab"?: unknown };
		const on = {
			...rest,
			"blocks.feature-grid": { populate: "*" },
			"blocks.media-text": { populate: { media } },
			"blocks.steps": { populate: { items: { populate: { media } } } },
		} as unknown as P["on"];
		// Another bad query fails again without the block: then the first error is the one to see.
		const page = await load({ ...populate, on }).catch(() => {
			throw error;
		});
		console.warn(`${source}: the CMS rejected the newest block fields; loaded without them`);
		return page;
	}
}

/** A design's body: the shared blocks plus the Tab, which only designs have. */
const designBodyPopulate = {
	on: { ...blocksPopulate.on, "blocks.tab": { populate: "*" } },
};

/**
 * Localized text and body blocks of a design, or `null` without a published translation in the
 * locale. The body is localized as a whole (blocks and their media), so it comes from `locale`.
 */
function loadLocalizedDesign(documentId: string, locale: Locale) {
	return cached(`design:text:${documentId}:${locale}`, TTL_MS, () =>
		withBlocks(designBodyPopulate, `Design ${documentId} (${locale})`, (body) =>
			cmsGetSingle<LocalizedDesign>(`/designs/${encodeURIComponent(documentId)}`, {
				locale,
				fields: ["title", "excerpt", "description"],
				populate: {
					specs: true,
					seo: seoPopulate,
					video: { populate: { file: media, poster: media } },
					body,
				},
			}),
		),
	);
}

export type { StoreLink };

export type DetailsPosition = NonNullable<Design["detailsPosition"]>;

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
	/**
	 * The designs the owner picked, in their order, when there are any; else ones picked from the
	 * same categories. Designs without a published translation in the locale are left out.
	 */
	related: DesignCardData[];
	/**
	 * A halo design's blocks, in the locale: those above its tabs (all of them without tabs). Empty
	 * for standard designs; a halo design with neither blocks nor tabs that can render uses the
	 * standard template.
	 */
	blocks: Block[];
	/** A halo design's tabs, after `blocks`: none, or at least two. */
	tabs: DesignTab[];
	/**
	 * Where a halo design's standard content (gallery, text, store buttons) is relative to its
	 * blocks. Always `top` without blocks, so the page is never empty.
	 */
	detailsPosition: DetailsPosition;
	/** A halo design's own accent colour, for its buttons, links, icons and step numbers. `null`: the site's. */
	accent: AccentTheme | null;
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
	// Once the owner picks any, only those show, even in a language none of them is translated to.
	const pickedAny = (shared.relatedDesigns ?? []).length > 0;
	const picked = (shared.relatedDesigns ?? []).flatMap(({ documentId }) => {
		const design = listing.find((item) => item.documentId === documentId);
		return design && design.documentId !== entry.documentId ? [design] : [];
	});
	const links = storeLinks(shared.storeLinks);
	// Mapped once per cache period, so a broken block is logged then rather than on every view.
	const onSkip = (component: string, reason: string) =>
		console.warn(`Design ${entry.slug} (${locale}): skipped ${component}: ${reason}`);
	const [{ intro: blocks, tabs }, video] = await cached(
		`design:blocks:${entry.documentId}:${locale}`,
		TTL_MS,
		async () => {
			const body = splitTabs(
				shared.kind === "halo"
					? toBlocks(localized.body, { resolve: cmsMediaUrl, fallbackStoreLinks: links, onSkip })
					: [],
				onSkip,
			);
			const [mapped] = localized.video
				? toBlocks([{ __component: "blocks.video", ...localized.video }], {
						resolve: cmsMediaUrl,
						onSkip,
					})
				: [];
			return [body, mapped?.type === "video" ? mapped : null] as const;
		},
	);
	const hasBlocks = blocks.length > 0 || tabs.length > 0;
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
		specs: (localized.specs ?? []).flatMap(({ label, value }) => {
			const text = value?.trim();
			return text ? [{ label, value: text }] : [];
		}),
		tags: (shared.tags ?? []).flatMap((tag) => {
			const name = tagNames.get(tag.documentId);
			return name === undefined ? [] : [name];
		}),
		categories: trail.flatMap((category) => {
			const name = categoryNames.get(category.documentId);
			return name === undefined ? [] : [{ slug: category.slug, name }];
		}),
		related:
			shared.showRelatedDesigns === false
				? []
				: (pickedAny ? picked : relatedTo(listing, entry, RELATED_LIMIT)).map(toCard),
		blocks,
		tabs,
		detailsPosition: (hasBlocks && shared.detailsPosition) || "top",
		accent: shared.kind === "halo" ? accentTheme(shared.accentColor) : null,
		video: hasBlocks ? null : video,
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

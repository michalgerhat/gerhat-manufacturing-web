import type {
	Media,
	Project,
	SharedSeo,
	SharedSpec,
	SharedStoreLink,
	Tag,
} from "@gerhat/cms-types";
import { type Block, toBlocks } from "#/lib/blocks";
import { ancestorsOf, relatedTo, sortListing } from "#/lib/catalog";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type GalleryItem, galleryItems } from "#/lib/media";
import { type StoreLink, storeLinks } from "#/lib/store-links";
import { cached } from "./cache.server";
import {
	type CategoryLink,
	loadCategoryNames,
	loadCategoryStructure,
	loadProjectIndex,
	loadProjectTexts,
	type ProjectCardData,
	toCard,
	withTexts,
} from "./catalog.server";
import { cmsGetAll, cmsGetSingle, cmsMediaUrl } from "./cms.server";

const TTL_MS = 60_000;
const RELATED_LIMIT = 4;

const mediaFields = ["url", "mime", "width", "height", "alternativeText", "formats"];

type MediaFields = Pick<
	Media,
	"documentId" | "url" | "mime" | "width" | "height" | "alternativeText" | "formats"
>;

interface SharedProject {
	kind: Project["kind"];
	cover?: MediaFields | null;
	gallery?: MediaFields[];
	storeLinks?: Pick<SharedStoreLink, "platform" | "url" | "label">[];
	tags?: Pick<Tag, "documentId">[];
}

/** Shared fields, media and relations of a project, from the default locale (see CLAUDE.md). */
function loadSharedProject(documentId: string): Promise<SharedProject | null> {
	return cached(`project:shared:${documentId}`, TTL_MS, () =>
		cmsGetSingle<SharedProject>(`/projects/${encodeURIComponent(documentId)}`, {
			locale: DEFAULT_LOCALE,
			fields: ["kind"],
			populate: {
				cover: { fields: mediaFields },
				gallery: { fields: mediaFields },
				storeLinks: true,
				tags: { fields: ["slug"] },
			},
		}),
	);
}

type LocalizedProject = Pick<Project, "title" | "excerpt" | "description" | "body"> & {
	specs?: Pick<SharedSpec, "label" | "value">[];
	seo?: Pick<SharedSeo, "metaTitle" | "metaDescription"> | null;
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
 * Localized text and body blocks of a project, or `null` without a published translation in the
 * locale. The body is localized as a whole (blocks and their media), so it comes from `locale`.
 */
function loadLocalizedProject(documentId: string, locale: Locale) {
	return cached(`project:text:${documentId}:${locale}`, TTL_MS, () =>
		cmsGetSingle<LocalizedProject>(`/projects/${encodeURIComponent(documentId)}`, {
			locale,
			fields: ["title", "excerpt", "description"],
			populate: {
				specs: true,
				seo: { fields: ["metaTitle", "metaDescription"] },
				body: blocksPopulate,
			},
		}),
	);
}

/** Tag names in a locale by documentId. Missing = no published translation. */
function loadTagNames(locale: Locale): Promise<Map<string, string>> {
	return cached(`tags:names:${locale}`, TTL_MS, async () => {
		const tags = await cmsGetAll<Pick<Tag, "documentId" | "name">>("/tags", {
			locale,
			fields: ["name"],
		});
		return new Map(tags.map((tag) => [tag.documentId, tag.name]));
	});
}

export type { StoreLink };

export interface ProjectPageData {
	slug: string;
	kind: Project["kind"];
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
	related: ProjectCardData[];
	/**
	 * A halo project's blocks, in the locale. Empty for standard projects, and for a halo project
	 * without a block that can render, which then uses the standard template.
	 */
	blocks: Block[];
	seo: { metaTitle: string | null; metaDescription: string | null };
	/** Locales the project is published in, for the language switcher. */
	availableLocales: Locale[];
	/** The breadcrumb category's slug trail from the top level, for the header highlight. */
	activeCategories: string[];
}

/**
 * Everything the design page shows. `null` when no published project has the slug, or it has no
 * translation in the locale. Relations and media come from the default locale, text from `locale`.
 */
export async function loadProjectPage({
	locale,
	slug,
}: {
	locale: Locale;
	slug: string;
}): Promise<ProjectPageData | null> {
	const index = await loadProjectIndex();
	const entry = index.find((project) => project.slug === slug);
	if (!entry) return null;

	const [shared, localized, textsByLocale, structure, categoryNames, tagNames] = await Promise.all([
		loadSharedProject(entry.documentId),
		loadLocalizedProject(entry.documentId, locale),
		Promise.all(LOCALES.map(async (l) => [l, await loadProjectTexts(l)] as const)),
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
	const links = storeLinks(shared.storeLinks);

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
		// Mapped once per cache period, so a broken block is logged then rather than on every view.
		blocks:
			shared.kind === "halo"
				? await cached(`project:blocks:${entry.documentId}:${locale}`, TTL_MS, async () =>
						toBlocks(localized.body, {
							resolve: cmsMediaUrl,
							fallbackStoreLinks: links,
							onSkip: (component, reason) =>
								console.warn(`Project ${entry.slug} (${locale}): skipped ${component}: ${reason}`),
						}),
					)
				: [],
		seo: {
			metaTitle: localized.seo?.metaTitle?.trim() || null,
			metaDescription: localized.seo?.metaDescription?.trim() || null,
		},
		availableLocales: textsByLocale
			.filter(([, localeTexts]) => localeTexts.has(entry.documentId))
			.map(([l]) => l),
		activeCategories: trail.map((category) => category.slug),
	};
}

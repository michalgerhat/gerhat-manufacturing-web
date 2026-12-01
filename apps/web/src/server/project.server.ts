import type {
	Media,
	Project,
	SharedSeo,
	SharedSpec,
	SharedStoreLink,
	Tag,
} from "@gerhat/cms-types";
import { ancestorsOf, relatedTo, sortListing } from "#/lib/catalog";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type GalleryItem, galleryItems } from "#/lib/media";
import { isHttpUrl } from "#/lib/paths";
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

type LocalizedProject = Pick<Project, "title" | "excerpt" | "description"> & {
	specs?: Pick<SharedSpec, "label" | "value">[];
	seo?: Pick<SharedSeo, "metaTitle" | "metaDescription"> | null;
};

/** Localized text of a project, or `null` without a published translation in the locale. */
function loadLocalizedProject(documentId: string, locale: Locale) {
	return cached(`project:text:${documentId}:${locale}`, TTL_MS, () =>
		cmsGetSingle<LocalizedProject>(`/projects/${encodeURIComponent(documentId)}`, {
			locale,
			fields: ["title", "excerpt", "description"],
			populate: { specs: true, seo: { fields: ["metaTitle", "metaDescription"] } },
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

export interface StoreLink {
	platform: SharedStoreLink["platform"];
	url: string;
	/** The owner's own button text; without it the page names the platform. */
	label: string | null;
}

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
		storeLinks: (shared.storeLinks ?? [])
			.filter((link) => isHttpUrl(link.url))
			.map(({ platform, url, label }) => ({ platform, url, label: label?.trim() || null })),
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

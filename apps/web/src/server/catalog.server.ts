import type { Category, Media, Project } from "@gerhat/cms-types";
import {
	ancestorsOf,
	childrenOf,
	descendantIds,
	PAGE_SIZE,
	paginate,
	projectsIn,
	type Sort,
	sortListing,
} from "#/lib/catalog";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "#/lib/i18n";
import { type ImageData, imageData } from "#/lib/media";
import type { MenuSourceCategory } from "#/lib/menu";
import { cached } from "./cache.server";
import { cmsGetAll, cmsGetSingle, cmsMediaUrl } from "./cms.server";

const TTL_MS = 60_000;

/**
 * Category structure (slug, parent, order, menu flag) from the default locale, which owns the
 * shared relations (see CLAUDE.md, "CMS rules"). Shared by the header menu and category pages.
 */
export function loadCategoryStructure(): Promise<MenuSourceCategory[]> {
	return cached("categories:structure", TTL_MS, () =>
		cmsGetAll<MenuSourceCategory>("/categories", {
			locale: DEFAULT_LOCALE,
			fields: ["slug", "order", "showInMenu"],
			populate: { parent: { fields: ["slug"] } },
		}),
	);
}

/** Category names in a locale by documentId. A missing entry means no published translation. */
export function loadCategoryNames(locale: Locale): Promise<Map<string, string>> {
	return cached(`categories:names:${locale}`, TTL_MS, async () => {
		const names = await cmsGetAll<Pick<Category, "documentId" | "name">>("/categories", {
			locale,
			fields: ["name"],
		});
		return new Map(names.map((category) => [category.documentId, category.name]));
	});
}

export interface IndexedProject {
	documentId: string;
	slug: string;
	sortIndex: number | null;
	categoryIds: string[];
	primaryCategoryId: string | null;
	cover: ImageData | null;
}

type CoverFields = Pick<Media, "url" | "width" | "height" | "alternativeText" | "formats">;

/** Every published project's shared fields and relations, from the default locale. */
export function loadProjectIndex(): Promise<IndexedProject[]> {
	return cached("projects:index", TTL_MS, async () => {
		const projects = await cmsGetAll<
			Pick<Project, "documentId" | "slug" | "sortIndex"> & {
				categories?: Pick<Category, "documentId">[];
				primaryCategory?: Pick<Category, "documentId"> | null;
				cover?: CoverFields | null;
			}
		>("/projects", {
			locale: DEFAULT_LOCALE,
			fields: ["slug", "sortIndex"],
			populate: {
				categories: { fields: ["slug"] },
				primaryCategory: { fields: ["slug"] },
				cover: { fields: ["url", "width", "height", "alternativeText", "formats"] },
			},
		});
		return projects.map((project) => ({
			documentId: project.documentId,
			slug: project.slug,
			sortIndex: project.sortIndex,
			categoryIds: (project.categories ?? []).map((category) => category.documentId),
			primaryCategoryId: project.primaryCategory?.documentId ?? null,
			cover: project.cover ? imageData(project.cover, cmsMediaUrl) : null,
		}));
	});
}

export type ProjectText = Pick<Project, "title" | "excerpt">;

/** Project titles and excerpts in a locale by documentId. Missing = no published translation. */
export function loadProjectTexts(locale: Locale): Promise<Map<string, ProjectText>> {
	return cached(`projects:texts:${locale}`, TTL_MS, async () => {
		const projects = await cmsGetAll<Pick<Project, "documentId" | "title" | "excerpt">>(
			"/projects",
			{ locale, fields: ["title", "excerpt"] },
		);
		return new Map(
			projects.map(({ documentId, title, excerpt }) => [documentId, { title, excerpt }]),
		);
	});
}

export interface CategoryLink {
	slug: string;
	name: string;
}

export interface ProjectCardData {
	slug: string;
	title: string;
	excerpt: string | null;
	image: ImageData | null;
}

/** A category's localized description (Markdown), or `null` when it has none. */
function loadCategoryDescription(documentId: string, locale: Locale): Promise<string | null> {
	return cached(`categories:description:${documentId}:${locale}`, TTL_MS, async () => {
		const category = await cmsGetSingle<Pick<Category, "description">>(
			`/categories/${encodeURIComponent(documentId)}`,
			{ locale, fields: ["description"] },
		);
		return category?.description?.trim() || null;
	});
}

/** Index entries joined with their text in a locale; untranslated projects are left out. */
export function withTexts(
	index: readonly IndexedProject[],
	texts: ReadonlyMap<string, ProjectText>,
): (IndexedProject & ProjectText)[] {
	return index.flatMap((project) => {
		const text = texts.get(project.documentId);
		return text ? [{ ...project, ...text }] : [];
	});
}

export function toCard(project: IndexedProject & ProjectText): ProjectCardData {
	return {
		slug: project.slug,
		title: project.title,
		excerpt: project.excerpt,
		image: project.cover,
	};
}

export interface CategoryPageData {
	category: CategoryLink;
	/** Localized Markdown shown under the heading. */
	description: string | null;
	/** Ancestors from the top level down to the parent; untranslated ones are left out. */
	ancestors: CategoryLink[];
	/** Direct sub-categories that have a translation in the locale. */
	subcategories: CategoryLink[];
	projects: ProjectCardData[];
	page: number;
	pageCount: number;
	total: number;
	/** Locales the category is published in, for the language switcher. */
	availableLocales: Locale[];
	/** The category's slug trail from the top level, for the header highlight. */
	activeCategories: string[];
}

export interface CategoryPageQuery {
	locale: Locale;
	slug: string;
	sort?: Sort;
	page?: number;
}

/**
 * One page of a category listing: the published projects in the category and all categories
 * below it, each once, sorted and paginated. `null` when the category doesn't exist or has no
 * translation in the locale. A page past the end is clamped to the last page.
 */
export async function loadCategoryPage({
	locale,
	slug,
	sort,
	page = 1,
}: CategoryPageQuery): Promise<CategoryPageData | null> {
	const [structure, namesByLocale, index, texts] = await Promise.all([
		loadCategoryStructure(),
		Promise.all(LOCALES.map(async (l) => [l, await loadCategoryNames(l)] as const)),
		loadProjectIndex(),
		loadProjectTexts(locale),
	]);
	const names = new Map(namesByLocale).get(locale) ?? new Map<string, string>();
	const category = structure.find((candidate) => candidate.slug === slug);
	const name = category && names.get(category.documentId);
	if (!category || name === undefined) return null;

	// Started now, awaited last, so it runs alongside the listing work.
	const description = loadCategoryDescription(category.documentId, locale);

	const link = (node: { documentId: string; slug: string }): CategoryLink[] => {
		const nodeName = names.get(node.documentId);
		return nodeName === undefined ? [] : [{ slug: node.slug, name: nodeName }];
	};

	const listing = withTexts(
		projectsIn(index, descendantIds(structure, category.documentId)),
		texts,
	);
	// A page past the end (a stale link, or a language switch to a locale with fewer
	// translated items) shows the last page; the route redirects to its URL.
	const lastPage = Math.max(1, Math.ceil(listing.length / PAGE_SIZE));
	const result = paginate(sortListing(listing, sort, locale), Math.min(page, lastPage));
	if (!result) return null;

	return {
		category: { slug: category.slug, name },
		description: await description,
		ancestors: ancestorsOf(structure, category.documentId).flatMap(link),
		subcategories: childrenOf(structure, category.documentId).flatMap(link),
		projects: result.items.map(toCard),
		page: result.page,
		pageCount: result.pageCount,
		total: result.total,
		availableLocales: namesByLocale
			.filter(([, localeNames]) => localeNames.has(category.documentId))
			.map(([l]) => l),
		activeCategories: [
			...ancestorsOf(structure, category.documentId).map((ancestor) => ancestor.slug),
			category.slug,
		],
	};
}

import type { Design, Tag } from "@gerhat/cms-types";
import { ancestorsOf, PAGE_SIZE, paginate } from "#/lib/catalog";
import type { Locale } from "#/lib/i18n";
import {
	buildSearchIndex,
	isSearchable,
	markdownToText,
	normalizeQuery,
	type SearchIndex,
	SUGGESTION_LIMIT,
	searchIds,
} from "#/lib/search";
import { cached } from "./cache.server";
import {
	type DesignCardData,
	type DesignText,
	type IndexedDesign,
	loadCategoryNames,
	loadCategoryStructure,
	loadDesignIndex,
	loadDesignTexts,
	toCard,
	withTexts,
} from "./catalog.server";
import { cmsGetAll } from "./cms.server";

/**
 * Rebuilt every minute from the cached catalog data, which is itself up to a minute old, so a
 * newly published design is searchable within about two minutes. Increment 10 adds a rebuild on
 * the Strapi publish webhook.
 */
const TTL_MS = 60_000;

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

/** Design descriptions (Markdown) in a locale by documentId. */
function loadDesignDescriptions(locale: Locale): Promise<Map<string, string>> {
	return cached(`designs:descriptions:${locale}`, TTL_MS, async () => {
		const designs = await cmsGetAll<Pick<Design, "documentId" | "description">>("/designs", {
			locale,
			fields: ["description"],
		});
		return new Map(
			designs.flatMap(({ documentId, description }) =>
				description ? [[documentId, description] as const] : [],
			),
		);
	});
}

type SearchableDesign = IndexedDesign & DesignText;

interface LocaleSearch {
	index: SearchIndex;
	designs: Map<string, SearchableDesign>;
}

/**
 * The search index of a locale: every design with a translation there. Relations (categories,
 * tags) come from the default locale's index, their names and the design's text from the locale.
 */
function loadLocaleSearch(locale: Locale): Promise<LocaleSearch> {
	return cached(`search:${locale}`, TTL_MS, async () => {
		const [structure, categoryNames, tagNames, designIndex, texts, descriptions] =
			await Promise.all([
				loadCategoryStructure(),
				loadCategoryNames(locale),
				loadTagNames(locale),
				loadDesignIndex(),
				loadDesignTexts(locale),
				loadDesignDescriptions(locale),
			]);
		const designs = withTexts(designIndex, texts);
		const names = (ids: Iterable<string>, byId: ReadonlyMap<string, string>) =>
			[...ids].flatMap((id) => byId.get(id) ?? []).join(" ");
		const categoryTrail = (design: IndexedDesign) => {
			const ids = new Set<string>();
			const own = design.primaryCategoryId
				? [design.primaryCategoryId, ...design.categoryIds]
				: design.categoryIds;
			for (const id of own) {
				for (const ancestor of ancestorsOf(structure, id)) ids.add(ancestor.documentId);
				ids.add(id);
			}
			return ids;
		};
		const index = buildSearchIndex(
			designs.map((design) => ({
				id: design.documentId,
				title: design.title,
				excerpt: design.excerpt ?? "",
				categories: names(categoryTrail(design), categoryNames),
				tags: names(design.tagIds, tagNames),
				description: markdownToText(descriptions.get(design.documentId) ?? ""),
			})),
		);
		return { index, designs: new Map(designs.map((design) => [design.documentId, design])) };
	});
}

/** Designs matching the query in a locale, best match first. */
async function searchDesigns(locale: Locale, query: string): Promise<SearchableDesign[]> {
	if (!isSearchable(query)) return [];
	const { index, designs } = await loadLocaleSearch(locale);
	return searchIds(index, query).flatMap((id) => designs.get(id) ?? []);
}

export interface SearchPageQuery {
	locale: Locale;
	q?: string;
	page?: number;
}

export interface SearchPageData {
	/** The normalized query; empty when the visitor hasn't searched (or typed too little). */
	query: string;
	designs: DesignCardData[];
	page: number;
	pageCount: number;
	total: number;
}

/**
 * One page of search results. An empty or too short query has no results. A page past the end
 * is clamped to the last page.
 */
export async function loadSearchPage({
	locale,
	q,
	page = 1,
}: SearchPageQuery): Promise<SearchPageData> {
	const query = normalizeQuery(q);
	const results = await searchDesigns(locale, query);
	const lastPage = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
	const result = paginate(results, Math.min(Math.max(page, 1), lastPage));
	return {
		query: isSearchable(query) ? query : "",
		designs: (result?.items ?? []).map(toCard),
		page: result?.page ?? 1,
		pageCount: result?.pageCount ?? 1,
		total: result?.total ?? 0,
	};
}

export interface SearchSuggestions {
	query: string;
	/** The best few matches. */
	designs: DesignCardData[];
	/** How many designs match in all, for "Show all N results". */
	total: number;
}

/** The header dropdown's suggestions for what the visitor has typed so far. */
export async function loadSearchSuggestions(
	locale: Locale,
	q: unknown,
): Promise<SearchSuggestions> {
	const query = normalizeQuery(q);
	const results = await searchDesigns(locale, query);
	return {
		query,
		designs: results.slice(0, SUGGESTION_LIMIT).map(toCard),
		total: results.length,
	};
}

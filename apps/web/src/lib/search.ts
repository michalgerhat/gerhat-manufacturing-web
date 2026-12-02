import MiniSearch, { type SearchOptions } from "minisearch";

/**
 * Design search: a MiniSearch index over the designs' text in one locale. Pure; the server
 * feeds it CMS data and keeps one index per locale in memory.
 */

/** Queries shorter than this (after trimming) don't search: too many meaningless matches. */
export const MIN_QUERY_LENGTH = 2;
/** The header and results page suggest designs from this many characters on. */
export const SUGGEST_MIN_LENGTH = 3;
/** Longer queries are cut, so a pasted essay can't make the server work hard. */
export const MAX_QUERY_LENGTH = 100;
/** How many designs the header dropdown suggests. */
export const SUGGESTION_LIMIT = 6;

/** One design's searchable text in a locale. */
export interface SearchDocument {
	id: string;
	title: string;
	excerpt: string;
	/** Names of the design's categories and their ancestors. */
	categories: string;
	tags: string;
	/** The description as plain text. */
	description: string;
}

/**
 * Lowercase, without diacritics ("Šroub" → "sroub"), so a visitor without a Czech keyboard finds
 * Czech words. NFD splits "š" into "s" and a combining caron, which is then dropped.
 */
export function foldText(text: string): string {
	return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * A search param as a query: whitespace collapsed, trimmed and cut to the maximum length.
 * Anything but a string is an empty query.
 */
export function normalizeQuery(value: unknown): string {
	if (typeof value !== "string") return "";
	// Cut by code points, so an emoji at the limit isn't split into half a character.
	return [...value.replace(/\s+/g, " ").trim()].slice(0, MAX_QUERY_LENGTH).join("").trim();
}

/** Whether a (normalized) query is long enough to search. */
export function isSearchable(query: string): boolean {
	return [...query].length >= MIN_QUERY_LENGTH;
}

/**
 * Markdown as plain text for the index: link and image text without their URLs, and without
 * HTML tags or formatting characters. Close enough for matching words; never rendered.
 */
export function markdownToText(markdown: string): string {
	return (
		markdown
			.replace(/```[^\n]*\n?/g, " ")
			// Only what looks like a tag: a lone "<" in the text ("holes < 5 mm") stays.
			.replace(/<\/?[a-z][^>]*>/gi, " ")
			.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
			.replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
			.replace(/[*_~`|]+/g, " ")
			.replace(/\s+/g, " ")
			.trim()
	);
}

const FIELDS = ["title", "excerpt", "categories", "tags", "description"] as const;

const searchOptions: SearchOptions = {
	// A title match counts most; tags and categories are what visitors type ("PLA", "organizer").
	boost: { title: 4, tags: 2, categories: 2, excerpt: 1.5 },
	// Every word must match, so adding a word narrows the results.
	combineWith: "AND",
	// Results while typing: "orga" finds "organizer".
	prefix: true,
	// A typo in a longer word still matches; short words would match too much.
	fuzzy: (term) => (term.length > 4 ? 0.2 : false),
};

export type SearchIndex = MiniSearch<SearchDocument>;

export function buildSearchIndex(documents: readonly SearchDocument[]): SearchIndex {
	const index = new MiniSearch<SearchDocument>({
		fields: [...FIELDS],
		processTerm: (term) => foldText(term),
		searchOptions,
	});
	index.addAll(documents);
	return index;
}

/** Ids of the designs matching the query, best match first. Empty for an unsearchable query. */
export function searchIds(index: SearchIndex, query: string): string[] {
	const normalized = normalizeQuery(query);
	if (!isSearchable(normalized)) return [];
	return index.search(normalized).map((result) => String(result.id));
}

import type { Locale } from "@gerhat/cms-types";
import type { SuggestionSource } from "#/components/search/search-box";
import { SUGGESTION_LIMIT } from "#/lib/search";
import { designCardsFixture } from "./catalog";

/**
 * Suggestions for stories: fixture designs whose title contains the query (case-insensitive).
 * The real index (prefix, fuzzy, diacritics) is tested on the server.
 */
export const suggestFixture: SuggestionSource = async (locale: Locale, query: string) => {
	const matches = designCardsFixture(locale).filter((design) =>
		design.title.toLowerCase().includes(query.toLowerCase()),
	);
	return { query, designs: matches.slice(0, SUGGESTION_LIMIT), total: matches.length };
};

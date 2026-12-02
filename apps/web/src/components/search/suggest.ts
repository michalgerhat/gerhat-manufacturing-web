import { getSearchSuggestions } from "#/server/search";
import type { SuggestionSource } from "./search-box";

/** Suggestions from the web server's search index (a server function call). */
export const suggestDesigns: SuggestionSource = (locale, q) =>
	getSearchSuggestions({ data: { locale, q } });

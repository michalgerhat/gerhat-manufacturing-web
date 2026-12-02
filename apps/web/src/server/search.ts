import { createServerFn } from "@tanstack/react-start";
import { parsePage } from "#/lib/catalog";
import { isLocale, type Locale } from "#/lib/i18n";
import { normalizeQuery } from "#/lib/search";
import { loadSearchPage, loadSearchSuggestions, type SearchPageQuery } from "./search.server";

export type { SearchPageData, SearchSuggestions } from "./search.server";

function parseLocale(value: unknown): Locale {
	if (!isLocale(value)) throw new Error(`Unsupported locale: ${String(value)}`);
	return value;
}

export const getSearchPage = createServerFn({ method: "GET" })
	.validator((input: unknown): SearchPageQuery => {
		const { locale, q, page } = (input ?? {}) as Record<string, unknown>;
		return { locale: parseLocale(locale), q: normalizeQuery(q), page: parsePage(page) };
	})
	.handler(({ data }) => loadSearchPage(data));

/** Called from the browser while the visitor types in the header search field. */
export const getSearchSuggestions = createServerFn({ method: "GET" })
	.validator((input: unknown) => {
		const { locale, q } = (input ?? {}) as Record<string, unknown>;
		return { locale: parseLocale(locale), q: normalizeQuery(q) };
	})
	.handler(({ data }) => loadSearchSuggestions(data.locale, data.q));

import type { Sort } from "./catalog";
import type { Locale } from "./i18n";

/** URL builders. Route segments are fixed English words; only the locale prefix differs. */
/** Whether `href` is the page at `pathname`, ignoring a trailing slash and URL encoding. */
export function isCurrentPath(pathname: string, href: string): boolean {
	const normalize = (path: string) => {
		const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;
		try {
			return decodeURI(trimmed);
		} catch {
			return trimmed;
		}
	};
	return normalize(pathname) === normalize(href);
}

export interface ListingSearch {
	sort?: Sort;
	page?: number;
}

/** `?sort=…&page=…` for a listing; default order and page 1 are left out. */
function listingQuery({ sort, page }: ListingSearch = {}): string {
	const params = new URLSearchParams();
	if (sort) params.set("sort", sort);
	if (page && page > 1) params.set("page", String(page));
	const query = params.toString();
	return query ? `?${query}` : "";
}

export const paths = {
	home: (locale: Locale) => `/${locale}`,
	about: (locale: Locale) => `/${locale}/about`,
	privacy: (locale: Locale) => `/${locale}/privacy`,
	aiDisclosure: (locale: Locale) => `/${locale}/ai-disclosure`,
	category: (locale: Locale, slug: string, search?: ListingSearch) =>
		`/${locale}/category/${encodeURIComponent(slug)}${listingQuery(search)}`,
	design: (locale: Locale, slug: string) => `/${locale}/design/${encodeURIComponent(slug)}`,
	search: (locale: Locale, search: { q?: string; page?: number } = {}) => {
		const params = new URLSearchParams();
		if (search.q) params.set("q", search.q);
		if (search.page && search.page > 1) params.set("page", String(search.page));
		const query = params.toString();
		return `/${locale}/search${query ? `?${query}` : ""}`;
	},
};

/** Whether `url` is an absolute http(s) URL, so a CMS value never becomes a `javascript:` link. */
export function isHttpUrl(url: string): boolean {
	try {
		const { protocol } = new URL(url);
		return protocol === "https:" || protocol === "http:";
	} catch {
		return false;
	}
}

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

export const paths = {
	home: (locale: Locale) => `/${locale}`,
	category: (locale: Locale, slug: string) => `/${locale}/category/${encodeURIComponent(slug)}`,
};

import { DEFAULT_LOCALE, LOCALES, type Locale } from "@gerhat/cms-types";

export { DEFAULT_LOCALE, LOCALES, type Locale };

/** Cookie that remembers a locale the visitor picked in the language switcher. Read only by `/`. */
export const LOCALE_COOKIE = "lang";
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
	return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * Picks the locale for `/`: a valid `lang` cookie wins, then the best `Accept-Language` match
 * (by quality, then order), then the default locale. Region subtags match their language
 * (`cs-CZ` → `cs`).
 */
export function negotiateLocale(
	acceptLanguage: string | null | undefined,
	cookie?: string,
): Locale {
	if (isLocale(cookie)) return cookie;
	if (!acceptLanguage) return DEFAULT_LOCALE;

	const ranges = acceptLanguage
		.split(",")
		.map((part, index) => {
			const [tag = "", ...params] = part.trim().split(";");
			const qParam = params.find((param) => param.trim().startsWith("q="));
			const q = qParam ? Number(qParam.trim().slice(2)) : 1;
			return {
				language: tag.trim().toLowerCase().split("-")[0],
				q: Number.isNaN(q) ? 0 : q,
				index,
			};
		})
		.filter((range) => range.q > 0)
		.toSorted((a, b) => b.q - a.q || a.index - b.index);

	return (
		(ranges.find((range) => isLocale(range.language))?.language as Locale | undefined) ??
		DEFAULT_LOCALE
	);
}

/** Reads one cookie's value from a `Cookie` header string (`document.cookie` has the same format). */
export function readCookie(header: string | null | undefined, name: string): string | undefined {
	if (!header) return undefined;
	for (const pair of header.split(";")) {
		const [key, ...value] = pair.trim().split("=");
		if (key !== name) continue;
		try {
			return decodeURIComponent(value.join("="));
		} catch {
			return undefined; // malformed escape sequence: ignore the cookie
		}
	}
	return undefined;
}

/**
 * The `document.cookie` string for a locale the visitor chose. `Secure` only on https, because
 * browsers drop a Secure cookie set from a plain-http page (local or LAN previews).
 */
export function localeCookie(locale: Locale, secure: boolean): string {
	return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/**
 * Swaps the locale prefix of a path and keeps the rest of the path and the query.
 * A path without a locale prefix gets the target locale's home.
 */
export function switchLocalePath(path: string, target: Locale): string {
	const [pathname = "/", query] = splitOnce(path, "?");
	const segments = pathname.split("/");
	if (!isLocale(segments[1])) return `/${target}`;
	segments[1] = target;
	return query === undefined ? segments.join("/") : `${segments.join("/")}?${query}`;
}

function splitOnce(value: string, separator: string): [string, string | undefined] {
	const index = value.indexOf(separator);
	return index === -1 ? [value, undefined] : [value.slice(0, index), value.slice(index + 1)];
}

/**
 * Whether a first path segment looks like a language code (`de`, `pt-br`) rather than a page.
 * An unsupported language is a 404; any other segment is a page missing its locale prefix.
 */
export function looksLikeLocale(segment: string): boolean {
	return /^[a-z]{2}(?:[-_][a-z]{2})?$/i.test(segment);
}

/** Puts a locale prefix in front of a path that has none (`/about?x=1` → `/en/about?x=1`). */
export function withLocalePrefix(path: string, locale: Locale): string {
	return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}

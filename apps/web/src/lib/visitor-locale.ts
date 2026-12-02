import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeaders } from "@tanstack/react-start/server";
import { LOCALE_COOKIE, type Locale, negotiateLocale, readCookie } from "./i18n";

/**
 * The visitor's locale for a URL without one: the `lang` cookie, then the browser's languages,
 * then the default. Read from the request on the server and from the browser on the client.
 */
export const visitorLocale = createIsomorphicFn()
	.server(
		(): Locale =>
			negotiateLocale(
				getRequestHeader("accept-language"),
				readCookie(getRequestHeader("cookie"), LOCALE_COOKIE),
			),
	)
	.client(
		(): Locale =>
			negotiateLocale(navigator.languages.join(","), readCookie(document.cookie, LOCALE_COOKIE)),
	);

/** Response headers for a redirect that depends on the visitor: shared caches must not store it. */
export const VISITOR_REDIRECT_HEADERS = {
	"Cache-Control": "private, no-store",
	Vary: "Accept-Language, Cookie",
};

/** Marks the server's response as a per-visitor redirect (no-op in the browser). */
export const markVisitorRedirect = createIsomorphicFn()
	.server(() => setResponseHeaders(new Headers(VISITOR_REDIRECT_HEADERS)))
	.client(() => {});

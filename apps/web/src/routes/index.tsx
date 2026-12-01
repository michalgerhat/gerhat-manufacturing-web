import { createFileRoute, redirect } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { LOCALE_COOKIE, type Locale, negotiateLocale, readCookie } from "#/lib/i18n";
import { paths } from "#/lib/paths";

/** The visitor's locale from the request on the server, or from the browser on the client. */
const visitorLocale = createIsomorphicFn()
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

/**
 * `/` has no content: it sends visitors to their language. A locale picked in the switcher
 * (`lang` cookie) wins over the browser's `Accept-Language`; the fallback is English.
 */
export const Route = createFileRoute("/")({
	server: {
		handlers: {
			// Full page loads get a plain 302 that shared caches must not store.
			GET: ({ request }) => {
				const locale = negotiateLocale(
					request.headers.get("accept-language"),
					readCookie(request.headers.get("cookie"), LOCALE_COOKIE),
				);
				return new Response(null, {
					status: 302,
					headers: {
						Location: paths.home(locale),
						"Cache-Control": "private, no-store",
						Vary: "Accept-Language, Cookie",
					},
				});
			},
		},
	},
	// Client-side navigation to `/`, and any request that reaches the router instead (e.g. HEAD).
	beforeLoad: () => {
		throw redirect({ href: paths.home(visitorLocale()) });
	},
});

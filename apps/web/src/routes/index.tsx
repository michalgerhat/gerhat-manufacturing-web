import { createFileRoute, redirect } from "@tanstack/react-router";
import { LOCALE_COOKIE, negotiateLocale, readCookie } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { VISITOR_REDIRECT_HEADERS, visitorLocale } from "#/lib/visitor-locale";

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
					headers: { Location: paths.home(locale), ...VISITOR_REDIRECT_HEADERS },
				});
			},
		},
	},
	// Client-side navigation to `/`, and any request that reaches the router instead (e.g. HEAD).
	beforeLoad: () => {
		throw redirect({ href: paths.home(visitorLocale()) });
	},
});

import { createMiddleware, createStart } from "@tanstack/react-start";

/**
 * How long shared caches (Cloudflare) keep a page: 5 minutes fresh, then served stale for up
 * to a day while it refreshes in the background. Browsers always revalidate (`max-age=0`), and
 * the CMS webhook purges the cache (`server/revalidate.server.ts`), so edits show without waiting.
 */
export const PAGE_CACHE_CONTROL = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";

/**
 * Adds `PAGE_CACHE_CONTROL` to successful HTML pages that don't set their own caching (the
 * per-visitor locale redirects say `no-store`). Errors, 404s and redirects are left uncached.
 */
const pageCaching = createMiddleware().server(async ({ next, handlerType }) => {
	const result = await next();
	const { response } = result;
	if (
		handlerType === "router" &&
		response.status === 200 &&
		response.headers.get("content-type")?.startsWith("text/html") &&
		!response.headers.has("cache-control")
	) {
		response.headers.set("Cache-Control", PAGE_CACHE_CONTROL);
	}
	return result;
});

export const startInstance = createStart(() => ({ requestMiddleware: [pageCaching] }));

import { createFileRoute } from "@tanstack/react-router";
import { sitemapXml } from "#/lib/sitemap";
import { siteOrigin } from "#/server/seo.server";
import { loadSitemapPages } from "#/server/sitemap.server";

/** Every indexable page in both locales, with language alternates and CMS `updatedAt` dates. */
export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: async () => {
				try {
					const pages = await loadSitemapPages();
					return new Response(sitemapXml(siteOrigin(), pages), {
						headers: {
							"Content-Type": "application/xml; charset=utf-8",
							"Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
						},
					});
				} catch (error) {
					// A crawler retries later; a half-empty sitemap would look like removed pages.
					console.error("Sitemap: loading pages failed", error);
					return new Response("Sitemap temporarily unavailable", {
						status: 503,
						headers: { "Retry-After": "300", "Cache-Control": "no-store" },
					});
				}
			},
		},
	},
});

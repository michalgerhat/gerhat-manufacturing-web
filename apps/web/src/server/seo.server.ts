import { getRequestUrl } from "@tanstack/react-start/server";
import { markdownToText } from "#/lib/search";
import { type PageSeo, type RawSeo, summarize, toPageSeo } from "#/lib/seo";
import { cmsMediaUrl } from "./cms.server";

/** What a CMS `seo` component needs from Strapi: its fields and the share image. */
export const seoPopulate = {
	fields: ["metaTitle", "metaDescription", "noindex"],
	populate: {
		ogImage: { fields: ["url", "mime", "width", "height", "alternativeText", "formats"] },
	},
};

/** A CMS `seo` component as page SEO, with absolute image URLs. */
export const toSeo = (seo: RawSeo): PageSeo => toPageSeo(seo, cmsMediaUrl);

let warned = false;
const warnOnce = (message: string) => {
	if (warned) return;
	warned = true;
	console.warn(message);
};

/**
 * The site's public origin, for canonical URLs, `hreflang`, the sitemap and link previews.
 * `SITE_URL` in production, where the app sits behind a proxy; otherwise the request's origin.
 * An invalid `SITE_URL` is logged and ignored rather than failing every page.
 */
export function siteOrigin(): string {
	const configured = process.env.SITE_URL?.trim();
	if (configured) {
		try {
			const { origin, protocol } = new URL(configured);
			if (protocol === "https:" || protocol === "http:") return origin;
		} catch {
			// falls through to the warning
		}
		warnOnce(`SITE_URL "${configured}" is not an http(s) URL; using the request's origin.`);
	} else if (process.env.NODE_ENV === "production") {
		warnOnce("SITE_URL is not set; canonical URLs use the request's origin.");
	}
	return getRequestUrl().origin;
}

/** A meta description from Markdown: plain text, cut at a word near 160 characters. */
export function markdownSummary(markdown: string | null | undefined): string | null {
	if (!markdown) return null;
	// The plain text keeps a space where formatting was ("**bold**." → "bold ."); close it up.
	return summarize(markdownToText(markdown).replace(/\s+([.,;:!?)])/g, "$1")) || null;
}

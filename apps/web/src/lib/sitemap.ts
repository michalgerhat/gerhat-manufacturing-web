import { DEFAULT_LOCALE, LOCALES, type Locale } from "./i18n";
import { absoluteUrl } from "./seo";

/** One page's language versions: its path in each locale it is published (and indexable) in. */
export type SitemapPage = Partial<Record<Locale, { path: string; lastmod?: string | null }>>;

const escapeXml = (value: string) =>
	value.replace(
		/[&<>"']/g,
		(char) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char] ?? char,
	);

/**
 * A sitemap with one `<url>` per language version. A page in several languages lists every
 * version (and `x-default`, the default locale's) as `xhtml:link` alternates, which Google reads
 * like `hreflang` links in the page.
 */
export function sitemapXml(origin: string, pages: readonly SitemapPage[]): string {
	const urls = pages.flatMap((page) => {
		const versions = LOCALES.flatMap((locale) => {
			const version = page[locale];
			return version ? [{ locale, ...version, url: absoluteUrl(origin, version.path) }] : [];
		});
		const alternates =
			versions.length > 1
				? [
						...versions.map(({ locale, url }) => ({ hreflang: locale as string, url })),
						...versions
							.filter(({ locale }) => locale === DEFAULT_LOCALE)
							.map(({ url }) => ({ hreflang: "x-default", url })),
					]
				: [];
		return versions.map(({ url, lastmod }) =>
			[
				"<url>",
				`<loc>${escapeXml(url)}</loc>`,
				...(lastmod ? [`<lastmod>${escapeXml(lastmod)}</lastmod>`] : []),
				...alternates.map(
					(alternate) =>
						`<xhtml:link rel="alternate" hreflang="${alternate.hreflang}" href="${escapeXml(alternate.url)}"/>`,
				),
				"</url>",
			].join(""),
		);
	});
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...urls,
		"</urlset>",
		"",
	].join("\n");
}

/** `robots.txt`: everything may be crawled except server-function endpoints; where the sitemap is. */
export function robotsTxt(origin: string): string {
	return [
		"User-agent: *",
		"Disallow: /_serverFn/",
		"",
		`Sitemap: ${absoluteUrl(origin, "/sitemap.xml")}`,
		"",
	].join("\n");
}

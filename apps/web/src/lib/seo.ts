import type { Media, SharedSeo } from "@gerhat/cms-types";
import { DEFAULT_LOCALE, type Locale, switchLocalePath } from "./i18n";
import { mediaUrl } from "./media";

/** An image for link previews (Open Graph / Twitter cards), with an absolute URL. */
export interface ShareImage {
	url: string;
	width: number | null;
	height: number | null;
	alt: string;
}

export type ShareImageMedia = Pick<
	Media,
	"url" | "mime" | "width" | "height" | "alternativeText" | "formats" | "updatedAt"
>;

/**
 * A link-preview view of an uploaded image: Strapi's `large` format (1000px wide) when there is
 * one, so social networks don't fetch a multi-megabyte original, otherwise the original. SVGs
 * and other non-raster files are skipped: social networks don't show them.
 */
export function shareImage(
	media: ShareImageMedia | null | undefined,
	resolve: (url: string) => string,
): ShareImage | null {
	if (!media || !/^image\/(?:jpeg|png|webp|gif)$/.test(media.mime)) return null;
	const large = media.formats?.large;
	const source = large ?? media;
	return {
		url: mediaUrl(source.url, media.updatedAt, resolve),
		width: source.width,
		height: source.height,
		alt: media.alternativeText?.trim() ?? "",
	};
}

/** A page's SEO overrides from its CMS `seo` component, blanks counting as unset. */
export interface PageSeo {
	metaTitle: string | null;
	metaDescription: string | null;
	image: ShareImage | null;
	noindex: boolean;
}

export type RawSeo =
	| (Pick<SharedSeo, "metaTitle" | "metaDescription" | "noindex"> & {
			ogImage?: ShareImageMedia | null;
	  })
	| null
	| undefined;

export function toPageSeo(seo: RawSeo, resolve: (url: string) => string): PageSeo {
	return {
		metaTitle: seo?.metaTitle?.trim() || null,
		metaDescription: seo?.metaDescription?.trim() || null,
		image: shareImage(seo?.ogImage, resolve),
		noindex: seo?.noindex === true,
	};
}

/** Site-wide SEO settings every page's head builds on. */
export interface SiteSeo {
	siteName: string;
	/** The public origin without a trailing slash (`https://gerhat.cz`). */
	origin: string;
	/** Fallback meta description: Global's default SEO description, else the tagline. */
	description: string | null;
	/** Fallback link-preview image: Global's default SEO image. */
	image: ShareImage | null;
}

/** An absolute URL on the site for a path (`/en/about` → `https://gerhat.cz/en/about`). */
export function absoluteUrl(origin: string, path: string): string {
	return new URL(path, `${origin}/`).href;
}

/** `Title | Site name`, or the site name alone when the title is the site name. */
export function pageTitle(title: string, siteName: string): string {
	return title === siteName ? title : `${title} | ${siteName}`;
}

/** Shortens text to at most `max` characters at a word boundary, with an ellipsis when cut. */
export function summarize(text: string, max = 160): string {
	const clean = text.replace(/\s+/g, " ").trim();
	if (clean.length <= max) return clean;
	const cut = clean.slice(0, max - 1);
	const space = cut.lastIndexOf(" ");
	return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.–—-]+$/, "")}…`;
}

const OG_LOCALES: Record<Locale, string> = { en: "en_US", cs: "cs_CZ" };

export interface HeadInput {
	site: SiteSeo;
	locale: Locale;
	/** The page's canonical path, with the locale prefix and any query that changes content. */
	path: string;
	/** The full `<title>`; see `pageTitle`. */
	title: string;
	description?: string | null;
	image?: ShareImage | null;
	/**
	 * Locales the page exists in, for `hreflang` alternates (with `x-default` on the default
	 * locale's version). Empty: no alternates.
	 */
	alternates?: readonly Locale[];
	/** Kept out of search results: no canonical or alternates, `robots: noindex`. */
	noindex?: boolean;
	/** Structured data, one `<script type="application/ld+json">` each. */
	jsonLd?: readonly object[];
	ogType?: "website" | "article";
}

type MetaTag = Record<string, string>;
type LinkTag = Record<string, string>;
type ScriptTag = { type: string; children: string };

const BACKSLASH = String.fromCharCode(92);

/**
 * JSON for an inline `<script>`: `<`, `>` and `&` escaped as JSON unicode escapes, so text from
 * the CMS can't close the script element; U+2028/2029 too, for older JavaScript parsers.
 */
export function inlineJson(data: unknown): string {
	// `Zl` and `Zp` are U+2028 and U+2029, the line and paragraph separators.
	return JSON.stringify(data).replace(
		/[<>&]|\p{Zl}|\p{Zp}/gu,
		(char) => `${BACKSLASH}u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
	);
}

/**
 * Meta, link and script tags for a page: title, description, robots, canonical, `hreflang` alternates,
 * Open Graph, Twitter card and JSON-LD. URLs are absolute on the site's origin.
 */
export function pageHead(input: HeadInput): {
	meta: MetaTag[];
	links: LinkTag[];
	scripts: ScriptTag[];
} {
	const { site, locale, path, title, noindex = false } = input;
	const url = absoluteUrl(site.origin, path);
	const description = input.description?.trim() || site.description;
	const image = input.image ?? site.image;
	const alternates = noindex ? [] : (input.alternates ?? []);

	const meta: MetaTag[] = [
		{ title },
		...(description ? [{ name: "description", content: description }] : []),
		...(noindex ? [{ name: "robots", content: "noindex" }] : []),
		{ property: "og:type", content: input.ogType ?? "website" },
		{ property: "og:site_name", content: site.siteName },
		{ property: "og:title", content: title },
		...(description ? [{ property: "og:description", content: description }] : []),
		{ property: "og:url", content: url },
		{ property: "og:locale", content: OG_LOCALES[locale] },
		...alternates
			.filter((other) => other !== locale)
			.slice(0, 1) // the router keeps one tag per property; with two locales one is enough
			.map((other) => ({ property: "og:locale:alternate", content: OG_LOCALES[other] })),
		...(image
			? [
					{ property: "og:image", content: image.url },
					...(image.width ? [{ property: "og:image:width", content: String(image.width) }] : []),
					...(image.height ? [{ property: "og:image:height", content: String(image.height) }] : []),
					...(image.alt ? [{ property: "og:image:alt", content: image.alt }] : []),
				]
			: []),
		{ name: "twitter:card", content: image ? "summary_large_image" : "summary" },
	];
	const scripts = (input.jsonLd ?? []).map((data) => ({
		type: "application/ld+json",
		children: inlineJson(data),
	}));

	const links: LinkTag[] = noindex ? [] : [{ rel: "canonical", href: url }];
	if (alternates.length > 0) {
		for (const other of alternates) {
			links.push({
				rel: "alternate",
				hrefLang: other,
				href: absoluteUrl(site.origin, switchLocalePath(path, other)),
			});
		}
		if (alternates.includes(DEFAULT_LOCALE)) {
			links.push({
				rel: "alternate",
				hrefLang: "x-default",
				href: absoluteUrl(site.origin, switchLocalePath(path, DEFAULT_LOCALE)),
			});
		}
	}
	return { meta, links, scripts };
}

// --- JSON-LD (schema.org) ---

/** The `@id` of the site's Organization node, so other nodes can point at it. */
export const organizationId = (origin: string) => `${origin}/#organization`;

export interface OrganizationInput {
	origin: string;
	name: string;
	logo: string | null;
	email: string | null;
	sameAs: readonly string[];
}

export function organizationLd({ origin, name, logo, email, sameAs }: OrganizationInput) {
	return {
		"@context": "https://schema.org",
		"@type": "Organization",
		"@id": organizationId(origin),
		name,
		url: `${origin}/`,
		...(logo ? { logo } : {}),
		...(email ? { email } : {}),
		...(sameAs.length > 0 ? { sameAs } : {}),
	};
}

export function websiteLd({
	origin,
	name,
	locale,
}: {
	origin: string;
	name: string;
	locale: Locale;
}) {
	return {
		"@context": "https://schema.org",
		"@type": "WebSite",
		"@id": `${origin}/#website`,
		name,
		url: `${origin}/`,
		inLanguage: locale,
		publisher: { "@id": organizationId(origin) },
	};
}

/** A breadcrumb trail of absolute URLs, top level first. */
export function breadcrumbLd(items: readonly { name: string; url: string }[]) {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: item.name,
			item: item.url,
		})),
	};
}

/**
 * A listing page's items in order (Google's "summary page" form: position and URL). `offset`
 * is the number of items on earlier pages, so positions continue across pagination.
 */
export function itemListLd(urls: readonly string[], offset = 0) {
	return {
		"@context": "https://schema.org",
		"@type": "ItemList",
		itemListElement: urls.map((url, index) => ({
			"@type": "ListItem",
			position: offset + index + 1,
			url,
		})),
	};
}

export interface DesignLdInput {
	origin: string;
	url: string;
	locale: Locale;
	name: string;
	description: string | null;
	images: readonly string[];
	keywords: readonly string[];
	category: string | null;
	storeUrls: readonly string[];
}

/**
 * A design as a `CreativeWork`. Not a `Product`: Google requires a price, reviews or a rating
 * for product results, and the site has none. Store links become offers with only a URL.
 */
export function designLd(input: DesignLdInput) {
	// Crawlers can't fetch inline (`data:`) images.
	const images = input.images.filter((url) => /^https?:\/\//.test(url));
	return {
		"@context": "https://schema.org",
		"@type": "CreativeWork",
		"@id": `${input.url}#design`,
		name: input.name,
		url: input.url,
		inLanguage: input.locale,
		...(input.description ? { description: input.description } : {}),
		...(images.length > 0 ? { image: images } : {}),
		...(input.keywords.length > 0 ? { keywords: input.keywords.join(", ") } : {}),
		...(input.category ? { genre: input.category } : {}),
		creator: { "@id": organizationId(input.origin) },
		...(input.storeUrls.length > 0
			? { offers: input.storeUrls.map((url) => ({ "@type": "Offer", url })) }
			: {}),
	};
}

import logotypeUrl from "#/assets/brand/gm-logotype.svg?url";
import type { LayoutPageData } from "#/server/layout";
import { absoluteUrl, organizationLd, type SiteSeo } from "./seo";

/** The `/$locale` layout's data from a `head()`'s matches; undefined while it failed to load. */
export function layoutData(
	matches: readonly { routeId: unknown; loaderData?: unknown }[],
): LayoutPageData | undefined {
	return matches.find((match) => match.routeId === "/$locale")?.loaderData as
		| LayoutPageData
		| undefined;
}

/** Site-wide SEO settings from the layout's data. */
export function siteSeo(layout: LayoutPageData): SiteSeo {
	return {
		siteName: layout.siteName,
		origin: layout.origin,
		description: layout.seo.description,
		image: layout.seo.image,
	};
}

/**
 * The site's Organization node: name, logo (the CMS logo, else the bundled logotype), contact
 * email and social profiles.
 */
export function siteOrganizationLd(layout: LayoutPageData) {
	return organizationLd({
		origin: layout.origin,
		name: layout.siteName,
		logo: absoluteUrl(layout.origin, layout.logo?.url ?? logotypeUrl),
		email: layout.contactEmail,
		sameAs: layout.socials.map((social) => social.url),
	});
}

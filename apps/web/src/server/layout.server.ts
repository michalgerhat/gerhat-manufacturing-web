import type { Global, SharedSocialLink } from "@gerhat/cms-types";
import { DEFAULT_LOCALE, type Locale } from "#/lib/i18n";
import { buildMenu, type MenuItem } from "#/lib/menu";
import { cached } from "./cache.server";
import { loadCategoryNames, loadCategoryStructure } from "./catalog.server";
import { cmsGetSingle, cmsMediaUrl } from "./cms.server";
import { loadAboutLocales } from "./pages.server";

export interface LayoutData {
	siteName: string;
	tagline: string | null;
	logo: { url: string; width: number | null; height: number | null } | null;
	contactEmail: string | null;
	socials: Pick<SharedSocialLink, "id" | "platform" | "url">[];
	menu: MenuItem[];
	/** Whether the About page is published in this locale (the footer links to it). */
	hasAbout: boolean;
}

const TTL_MS = 60_000;

/**
 * Header and footer data for one locale: global settings, the category menu, and whether About
 * exists. `hasAbout` is read outside the layout cache, so the footer link and the About page
 * always agree.
 */
export async function loadLayoutData(locale: Locale): Promise<LayoutData> {
	const [layout, aboutLocales] = await Promise.all([loadCachedLayout(locale), loadAboutLocales()]);
	return { ...layout, hasAbout: aboutLocales.includes(locale) };
}

function loadCachedLayout(locale: Locale): Promise<Omit<LayoutData, "hasAbout">> {
	return cached(`layout:${locale}`, TTL_MS, async () => {
		const [structure, names, global] = await Promise.all([
			loadCategoryStructure(),
			loadCategoryNames(locale),
			loadGlobal(locale),
		]);

		return {
			siteName: global?.siteName ?? "Gerhat Manufacturing",
			tagline: global?.tagline ?? null,
			logo: global?.logo
				? {
						url: cmsMediaUrl(global.logo.url),
						width: global.logo.width,
						height: global.logo.height,
					}
				: null,
			contactEmail: global?.contact?.email ?? null,
			socials: (global?.socials ?? []).map(({ id, platform, url }) => ({ id, platform, url })),
			menu: buildMenu(structure, names, locale),
		};
	});
}

async function loadGlobal(locale: Locale): Promise<Global | null> {
	const query = {
		fields: ["siteName", "tagline"],
		populate: { logo: { fields: ["url", "width", "height"] }, contact: true, socials: true },
	};
	// Fall back to the default locale while the requested one has no published translation.
	return (
		(await cmsGetSingle<Global>("/global", { ...query, locale })) ??
		(locale === DEFAULT_LOCALE
			? null
			: cmsGetSingle<Global>("/global", { ...query, locale: DEFAULT_LOCALE }))
	);
}

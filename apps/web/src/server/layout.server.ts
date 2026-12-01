import type { Category, Global, SharedSocialLink } from "@gerhat/cms-types";
import { DEFAULT_LOCALE, type Locale } from "#/lib/i18n";
import { buildMenu, type MenuItem, type MenuSourceCategory } from "#/lib/menu";
import { cached } from "./cache.server";
import { cmsGetAll, cmsGetSingle, cmsMediaUrl } from "./cms.server";

export interface LayoutData {
	siteName: string;
	tagline: string | null;
	logo: { url: string; width: number | null; height: number | null } | null;
	contactEmail: string | null;
	socials: Pick<SharedSocialLink, "id" | "platform" | "url">[];
	menu: MenuItem[];
}

const TTL_MS = 60_000;

/** Header and footer data for one locale: global settings and the category menu. */
export function loadLayoutData(locale: Locale): Promise<LayoutData> {
	return cached(`layout:${locale}`, TTL_MS, async () => {
		const [structure, names, global] = await Promise.all([
			// Relations are only reliable in the default locale (see CLAUDE.md, "CMS rules").
			cmsGetAll<MenuSourceCategory>("/categories", {
				locale: DEFAULT_LOCALE,
				fields: ["slug", "order", "showInMenu"],
				populate: { parent: { fields: ["slug"] } },
			}),
			cmsGetAll<Pick<Category, "documentId" | "name">>("/categories", {
				locale,
				fields: ["name"],
			}),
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
			menu: buildMenu(
				structure,
				new Map(names.map((category) => [category.documentId, category.name])),
				locale,
			),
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

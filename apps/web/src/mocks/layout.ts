import type { Locale } from "@gerhat/cms-types";
import { buildMenu } from "#/lib/menu";
import { categories, global } from "./fixtures";

/** Header/footer props built from the fixtures with the real menu builder, for stories. */
export function layoutFixture(locale: Locale) {
	const structure = categories("en").map(({ documentId, slug, order, showInMenu, parent }) => ({
		documentId,
		slug,
		order,
		showInMenu,
		parent,
	}));
	const names = new Map(categories(locale).map((category) => [category.documentId, category.name]));
	const site = global(locale);
	return {
		locale,
		siteName: site.siteName,
		tagline: site.tagline,
		contactEmail: site.contact?.email ?? null,
		contactAddress: site.contact?.address?.trim() || null,
		socials: site.socials ?? [],
		menu: buildMenu(structure, names, locale),
		languageHrefs: { en: "/en", cs: "/cs" } satisfies Record<Locale, string>,
		currentPath: `/${locale}`,
	};
}

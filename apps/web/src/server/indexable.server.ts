import type { About, SharedSeo } from "@gerhat/cms-types";
import { LOCALES, type Locale } from "#/lib/i18n";
import { cached } from "./cache.server";
import { cmsGetAll, cmsGetSingle } from "./cms.server";

/**
 * Which language versions search engines may index: published and not marked `noindex` in the
 * CMS (`seo.noindex` is localized). Shared by the sitemap and the pages' `hreflang` alternates,
 * so neither points at a version that keeps itself out of search.
 */

const TTL_MS = 60_000;

export interface IndexableDocument {
	documentId: string;
	slug: string;
	updatedAt: string;
}

type Listed = IndexableDocument & { seo?: Pick<SharedSeo, "noindex"> | null };

/** A locale's published documents of a collection, without the ones marked `noindex`. */
export function loadIndexable(
	collection: "designs" | "categories",
	locale: Locale,
): Promise<IndexableDocument[]> {
	return cached(`indexable:${collection}:${locale}`, TTL_MS, async () => {
		const documents = await cmsGetAll<Listed>(`/${collection}`, {
			locale,
			fields: ["slug", "updatedAt"],
			populate: { seo: { fields: ["noindex"] } },
		});
		return documents
			.filter((document) => document.seo?.noindex !== true)
			.map(({ documentId, slug, updatedAt }) => ({ documentId, slug, updatedAt }));
	});
}

/** The locales among `locales` in which a document is published and indexable. */
export async function indexableLocales(
	collection: "designs" | "categories",
	documentId: string,
	locales: readonly Locale[],
): Promise<Locale[]> {
	const found = await Promise.all(
		locales.map(async (locale) =>
			(await loadIndexable(collection, locale)).some(
				(document) => document.documentId === documentId,
			)
				? [locale]
				: [],
		),
	);
	return found.flat();
}

export type SingleMeta = Pick<About, "updatedAt"> & {
	title?: string;
	seo?: Pick<SharedSeo, "noindex"> | null;
};

/**
 * A single type's update time (and About's title) in a locale; `null` when unpublished. A failed
 * request is logged and counts as unpublished, like the optional About page does elsewhere.
 */
export function loadSingleMeta(type: "home" | "about", locale: Locale): Promise<SingleMeta | null> {
	return cached(`indexable:${type}:${locale}`, TTL_MS, async () => {
		try {
			return await cmsGetSingle<SingleMeta>(`/${type}`, {
				locale,
				fields: type === "about" ? ["title", "updatedAt"] : ["updatedAt"],
				populate: { seo: { fields: ["noindex"] } },
			});
		} catch (error) {
			console.warn(`${type} (${locale}): SEO check failed`, error);
			return null;
		}
	});
}

/** The locales among `locales` whose version of a single type isn't marked `noindex`. */
export async function indexableSingleLocales(
	type: "home" | "about",
	locales: readonly Locale[] = LOCALES,
): Promise<Locale[]> {
	const metas = await Promise.all(locales.map((locale) => loadSingleMeta(type, locale)));
	return locales.filter((_, index) => metas[index]?.seo?.noindex !== true);
}

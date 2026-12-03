import type { About } from "@gerhat/cms-types";
import { LOCALES, type Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import type { SitemapPage } from "#/lib/sitemap";
import { loadCategoryStructure, loadDesignIndex } from "./catalog.server";
import {
	type IndexableDocument,
	loadIndexable,
	loadSingleMeta,
	type SingleMeta,
} from "./indexable.server";
import { hasTitle } from "./pages.server";

/**
 * Pages for a collection: one per document the site serves (known to the default locale's
 * structure, as the routes require), with each locale it is published and indexable in.
 */
function collectionPages(
	served: ReadonlySet<string>,
	byLocale: readonly (readonly [Locale, IndexableDocument[]])[],
	path: (locale: Locale, slug: string) => string,
): SitemapPage[] {
	const pages = new Map<string, SitemapPage>();
	for (const [locale, documents] of byLocale) {
		for (const document of documents) {
			if (!served.has(document.documentId)) continue;
			const page = pages.get(document.documentId) ?? {};
			page[locale] = { path: path(locale, document.slug), lastmod: document.updatedAt };
			pages.set(document.documentId, page);
		}
	}
	return [...pages.values()];
}

/**
 * Every indexable page of the site in every locale it exists in: home, About, privacy, AI
 * disclosure, the categories and the designs. Pages marked `noindex` in the CMS, and search, are left out.
 */
export async function loadSitemapPages(): Promise<SitemapPage[]> {
	const perLocale = <T>(load: (locale: Locale) => Promise<T>) =>
		Promise.all(LOCALES.map(async (locale) => [locale, await load(locale)] as const));

	const [structure, index, categories, designs, homes, abouts] = await Promise.all([
		loadCategoryStructure(),
		loadDesignIndex(),
		perLocale((locale) => loadIndexable("categories", locale)),
		perLocale((locale) => loadIndexable("designs", locale)),
		perLocale((locale) => loadSingleMeta("home", locale)),
		perLocale((locale) => loadSingleMeta("about", locale)),
	]);

	const single = (
		entries: readonly (readonly [Locale, SingleMeta | null])[],
		path: (locale: Locale) => string,
		exists: (meta: SingleMeta | null) => boolean,
	): SitemapPage =>
		Object.fromEntries(
			entries.flatMap(([locale, meta]) =>
				exists(meta) && meta?.seo?.noindex !== true
					? [[locale, { path: path(locale), lastmod: meta?.updatedAt ?? null }]]
					: [],
			),
		);

	return [
		// Home renders in every locale, with or without a published Home.
		single(homes, paths.home, () => true),
		single(abouts, paths.about, (meta) => hasTitle(meta as Pick<About, "title"> | null)),
		Object.fromEntries(LOCALES.map((locale) => [locale, { path: paths.privacy(locale) }])),
		Object.fromEntries(LOCALES.map((locale) => [locale, { path: paths.aiDisclosure(locale) }])),
		...collectionPages(
			new Set(structure.map((category) => category.documentId)),
			categories,
			(locale, slug) => paths.category(locale, slug),
		),
		...collectionPages(new Set(index.map((design) => design.documentId)), designs, paths.design),
	].filter((page) => Object.keys(page).length > 0);
}

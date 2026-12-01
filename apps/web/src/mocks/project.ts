import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { toBlocks } from "#/lib/blocks";
import { galleryItems } from "#/lib/media";
import type { ProjectPageData } from "#/server/project";
import { projectCardsFixture } from "./catalog";
import { categories, projects, tags } from "./fixtures";

/** A design page built from the fixtures (default: the first standard project), for stories. */
export function projectPageFixture(locale: Locale, slug = "standard-project-1"): ProjectPageData {
	const project = projects(locale).find((candidate) => candidate.slug === slug);
	const shared = projects(DEFAULT_LOCALE).find((candidate) => candidate.slug === slug);
	if (!project || !shared) throw new Error(`No fixture project ${slug} in ${locale}`);
	const names = new Map(categories(locale).map((category) => [category.documentId, category]));
	const primary = shared.primaryCategory ? names.get(shared.primaryCategory.documentId) : undefined;
	const tagNames = new Map(tags(locale).map((tag) => [tag.documentId, tag.name]));
	const storeLinks = (shared.storeLinks ?? []).map(({ platform, url, label }) => ({
		platform,
		url,
		label,
	}));
	return {
		slug: project.slug,
		kind: project.kind,
		title: project.title,
		excerpt: project.excerpt,
		description: project.description,
		gallery: galleryItems(
			[...(shared.cover ? [shared.cover] : []), ...(shared.gallery ?? [])],
			(url) => url,
		),
		storeLinks,
		specs: (project.specs ?? []).map(({ label, value }) => ({ label, value })),
		tags: (shared.tags ?? []).flatMap((tag) => tagNames.get(tag.documentId) ?? []),
		categories: primary ? [{ slug: primary.slug, name: primary.name }] : [],
		related: projectCardsFixture(locale)
			.filter((card) => card.slug !== slug)
			.slice(0, 4),
		blocks:
			project.kind === "halo"
				? toBlocks(project.body, { resolve: (url) => url, fallbackStoreLinks: storeLinks })
				: [],
		seo: { metaTitle: null, metaDescription: null },
		availableLocales: ["en", "cs"],
		activeCategories: primary ? [primary.slug] : [],
	};
}

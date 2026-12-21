import { DEFAULT_LOCALE, type Design, type Locale } from "@gerhat/cms-types";
import { accentTheme } from "#/lib/accent";
import { splitTabs, toBlocks } from "#/lib/blocks";
import { galleryItems } from "#/lib/media";
import { storeLinks as storeLinksOf } from "#/lib/store-links";
import type { DesignPageData } from "#/server/design";
import { designCardsFixture } from "./catalog";
import { categories, designs, tags } from "./fixtures";

/** A design page built from the fixtures (default: the first standard design), for stories. */
export function designPageFixture(locale: Locale, slug = "standard-design-1"): DesignPageData {
	const design = designs(locale).find((candidate) => candidate.slug === slug);
	const shared = designs(DEFAULT_LOCALE).find((candidate) => candidate.slug === slug);
	if (!design || !shared) throw new Error(`No fixture design ${slug} in ${locale}`);
	const names = new Map(categories(locale).map((category) => [category.documentId, category]));
	const primary = shared.primaryCategory ? names.get(shared.primaryCategory.documentId) : undefined;
	const tagNames = new Map(tags(locale).map((tag) => [tag.documentId, tag.name]));
	const storeLinks = storeLinksOf(shared.storeLinks);
	const { intro: blocks, tabs } = splitTabs(
		design.kind === "halo"
			? toBlocks(design.body, { resolve: (url) => url, fallbackStoreLinks: storeLinks })
			: [],
	);
	return {
		slug: design.slug,
		kind: design.kind,
		title: design.title,
		excerpt: design.excerpt,
		description: design.description,
		gallery: galleryItems(
			[...(shared.cover ? [shared.cover] : []), ...(shared.gallery ?? [])],
			(url) => url,
		),
		storeLinks,
		specs: (design.specs ?? []).map(({ label, value }) => ({ label, value: value.trim() })),
		tags: (shared.tags ?? []).flatMap((tag) => tagNames.get(tag.documentId) ?? []),
		categories: primary ? [{ slug: primary.slug, name: primary.name }] : [],
		related: designCardsFixture(locale)
			.filter((card) => card.slug !== slug)
			.slice(0, 4),
		blocks,
		tabs,
		detailsPosition: ((blocks.length > 0 || tabs.length > 0) && shared.detailsPosition) || "top",
		accent: design.kind === "halo" ? accentTheme(shared.accentColor) : null,
		video: videoFixture(design.video),
		summary: null,
		seo: { metaTitle: null, metaDescription: null, image: null, noindex: false },
		shareImage: null,
		availableLocales: ["en", "cs"],
		alternateLocales: ["en", "cs"],
		activeCategories: primary ? [primary.slug] : [],
	};
}

function videoFixture(video: Design["video"]): DesignPageData["video"] {
	const [block] = video
		? toBlocks([{ __component: "blocks.video", ...video }], { resolve: (url) => url })
		: [];
	return block?.type === "video" ? block : null;
}

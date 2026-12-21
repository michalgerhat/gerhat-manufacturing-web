import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { type Block, toBlocks } from "#/lib/blocks";
import { imageData } from "#/lib/media";
import type { CategoryCardData, HomePageData } from "#/server/pages";
import { designCardsFixture } from "./catalog";
import { categories, designs, home } from "./fixtures";

const resolve = (url: string) => url;

/** Category cards for a locale's featured categories (untranslated ones left out), for stories. */
export function categoryCardsFixture(locale: Locale): CategoryCardData[] {
	const names = new Map(categories(locale).map((category) => [category.documentId, category.name]));
	return (home(DEFAULT_LOCALE).featuredCategories ?? []).flatMap((category) => {
		const name = names.get(category.documentId);
		return name === undefined
			? []
			: [
					{
						slug: category.slug,
						name,
						image: category.cover ? imageData(category.cover, resolve) : null,
					},
				];
	});
}

/** Design cards by documentId in a locale, like the server's lane resolver. */
function resolveDesigns(locale: Locale) {
	const cards = new Map(designCardsFixture(locale).map((card) => [card.slug, card]));
	const slugs = new Map(designs(locale).map((design) => [design.documentId, design.slug]));
	return (documentIds: string[]) =>
		documentIds.flatMap((id) => {
			const card = cards.get(slugs.get(id) ?? "");
			return card ? [card] : [];
		});
}

/** The home page built from the fixtures. */
function homePageFixture(locale: Locale): HomePageData {
	const data = home(locale);
	const anchors = new Set<string>();
	const [hero] = data.hero
		? toBlocks([{ __component: "blocks.hero", ...data.hero }], { resolve, anchors })
		: [];
	return {
		hero: hero?.type === "hero" ? hero : null,
		featuredCategories: categoryCardsFixture(locale),
		blocks: toBlocks(data.blocks, { resolve, resolveDesigns: resolveDesigns(locale), anchors }),
		seo: { metaTitle: null, metaDescription: null, image: null, noindex: false },
		shareImage: null,
		alternateLocales: ["en", "cs"],
	};
}

/** The home fixture's first design lane in a locale, for the lane's stories. */
export function designLaneFixture(locale: Locale = "en") {
	const lane = homePageFixture(locale).blocks.find(
		(block): block is Extract<Block, { type: "design-lane" }> => block.type === "design-lane",
	);
	if (!lane) throw new Error("No design lane in the home fixture");
	return lane;
}

/** The home fixture's rich design lane in a locale, for the rich lane's stories. */
export function richDesignLaneFixture(locale: Locale = "en") {
	const lane = homePageFixture(locale).blocks.find(
		(block): block is Extract<Block, { type: "rich-design-lane" }> =>
			block.type === "rich-design-lane",
	);
	if (!lane) throw new Error("No rich design lane in the home fixture");
	return lane;
}

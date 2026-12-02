import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { toBlocks } from "#/lib/blocks";
import { imageData } from "#/lib/media";
import type { AboutPageData, CategoryCardData, HomePageData } from "#/server/pages";
import { projectCardsFixture } from "./catalog";
import { about, categories, home } from "./fixtures";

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

/** The home page built from the fixtures, for stories. */
export function homePageFixture(locale: Locale): HomePageData {
	const data = home(locale);
	const cards = new Map(projectCardsFixture(locale).map((card) => [card.slug, card]));
	const [hero] = data.hero
		? toBlocks([{ __component: "blocks.hero", ...data.hero }], { resolve })
		: [];
	return {
		hero: hero?.type === "hero" ? hero : null,
		featuredProjects: (home(DEFAULT_LOCALE).featuredProjects ?? []).flatMap(
			(project) => cards.get(project.slug) ?? [],
		),
		featuredCategories: categoryCardsFixture(locale),
		blocks: toBlocks(data.blocks, { resolve }),
		seo: { metaTitle: null, metaDescription: null },
	};
}

/** The About page built from the fixtures, for stories. */
export function aboutPageFixture(locale: Locale): AboutPageData {
	const data = about(locale);
	return {
		title: data.title,
		blocks: toBlocks(data.blocks, { resolve }),
		seo: { metaTitle: null, metaDescription: null },
		availableLocales: ["en", "cs"],
	};
}

import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { type Block, toBlocks } from "#/lib/blocks";
import { imageData } from "#/lib/media";
import type { AboutPageData, CategoryCardData, HomePageData } from "#/server/pages";
import { projectCardsFixture } from "./catalog";
import { about, categories, home, projects } from "./fixtures";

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

/** Project cards by documentId in a locale, like the server's lane resolver. */
function resolveProjects(locale: Locale) {
	const cards = new Map(projectCardsFixture(locale).map((card) => [card.slug, card]));
	const slugs = new Map(projects(locale).map((project) => [project.documentId, project.slug]));
	return (documentIds: string[]) =>
		documentIds.flatMap((id) => {
			const card = cards.get(slugs.get(id) ?? "");
			return card ? [card] : [];
		});
}

/** The home page built from the fixtures, for stories. */
export function homePageFixture(locale: Locale): HomePageData {
	const data = home(locale);
	const [hero] = data.hero
		? toBlocks([{ __component: "blocks.hero", ...data.hero }], { resolve })
		: [];
	return {
		hero: hero?.type === "hero" ? hero : null,
		featuredCategories: categoryCardsFixture(locale),
		blocks: toBlocks(data.blocks, { resolve, resolveProjects: resolveProjects(locale) }),
		seo: { metaTitle: null, metaDescription: null },
	};
}

/** The home fixture's first project lane in a locale, for the lane's stories. */
export function projectLaneFixture(locale: Locale = "en") {
	const lane = homePageFixture(locale).blocks.find(
		(block): block is Extract<Block, { type: "project-lane" }> => block.type === "project-lane",
	);
	if (!lane) throw new Error("No project lane in the home fixture");
	return lane;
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

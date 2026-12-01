import type { Locale } from "@gerhat/cms-types";
import { imageData } from "#/lib/media";
import type { ProjectCardData } from "#/server/catalog";
import { projects } from "./fixtures";

/** Project cards built from the fixtures, for stories. */
export function projectCardsFixture(locale: Locale, count?: number): ProjectCardData[] {
	return projects(locale)
		.slice(0, count)
		.map((project) => ({
			slug: project.slug,
			title: project.title,
			excerpt: project.excerpt,
			image: project.cover ? imageData(project.cover, (url) => url) : null,
		}));
}

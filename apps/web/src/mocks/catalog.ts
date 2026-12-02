import type { Locale } from "@gerhat/cms-types";
import { imageData } from "#/lib/media";
import type { DesignCardData } from "#/server/catalog";
import { designs } from "./fixtures";

/** Design cards built from the fixtures, for stories. */
export function designCardsFixture(locale: Locale, count?: number): DesignCardData[] {
	return designs(locale)
		.slice(0, count)
		.map((design) => ({
			slug: design.slug,
			title: design.title,
			excerpt: design.excerpt,
			image: design.cover ? imageData(design.cover, (url) => url) : null,
		}));
}

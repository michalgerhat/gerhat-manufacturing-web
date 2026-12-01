import type { Media } from "@gerhat/cms-types";

/** What an `<img>` needs: a fallback source, width descriptors and intrinsic size (no CLS). */
export interface ImageData {
	src: string;
	srcSet: string | null;
	width: number | null;
	height: number | null;
	alt: string;
}

/**
 * An `<img>` view of a Strapi image: the original plus Strapi's resized formats as a `srcset`,
 * smallest first. Without a known original width there is no `srcset`, because the original
 * could not be listed in it and the browser would never pick more than the largest format.
 * `resolve` turns the CMS's (possibly relative) URLs into absolute ones.
 */
export function imageData(
	media: Pick<Media, "url" | "width" | "height" | "alternativeText" | "formats">,
	resolve: (url: string) => string,
): ImageData {
	const base: ImageData = {
		src: resolve(media.url),
		srcSet: null,
		width: media.width,
		height: media.height,
		alt: media.alternativeText ?? "",
	};
	if (!media.width) return base;

	const candidates = [
		...Object.values(media.formats ?? {}).filter((format) => format !== undefined),
		{ url: media.url, width: media.width },
	]
		.filter((candidate) => candidate.width > 0)
		.toSorted((a, b) => a.width - b.width);
	// The sort is stable and formats come first, so a format as wide as the original wins.
	const unique = candidates.filter(
		(candidate, index) =>
			candidates.findIndex((other) => other.width === candidate.width) === index,
	);
	return {
		...base,
		srcSet: unique.map((candidate) => `${resolve(candidate.url)} ${candidate.width}w`).join(", "),
	};
}

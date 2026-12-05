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
 * The absolute URL of a media file, or of one of its formats, versioned by the file's last change
 * (`?v=`). Media is cached for a year as immutable (`apps/cms/config/plugins.ts`), but Strapi keeps
 * a file's URL when it is replaced, so without the version visitors and Cloudflare would keep
 * showing the old file. Inline `data:` URLs (Storybook and test placeholders) stay as they are.
 */
export function mediaUrl(url: string, updatedAt: string, resolve: (url: string) => string): string {
	const absolute = resolve(url);
	const time = Date.parse(updatedAt);
	if (Number.isNaN(time) || absolute.startsWith("data:")) return absolute;
	return `${absolute}${absolute.includes("?") ? "&" : "?"}v=${time.toString(36)}`;
}

/**
 * An `<img>` view of a Strapi image: the original plus Strapi's resized formats as a `srcset`,
 * smallest first. Without a known original width there is no `srcset`, because the original
 * could not be listed in it and the browser would never pick more than the largest format.
 * `resolve` turns the CMS's (possibly relative) URLs into absolute ones.
 */
export function imageData(
	media: Pick<Media, "url" | "width" | "height" | "alternativeText" | "formats" | "updatedAt">,
	resolve: (url: string) => string,
): ImageData {
	const url = (path: string) => mediaUrl(path, media.updatedAt, resolve);
	const base: ImageData = {
		src: url(media.url),
		srcSet: null,
		width: media.width,
		height: media.height,
		alt: media.alternativeText?.trim() ?? "",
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
		srcSet: unique.map((candidate) => `${url(candidate.url)} ${candidate.width}w`).join(", "),
	};
}

/** One `sizes` entry: the box's width under an optional media condition (none for the last). */
export interface SizeRule {
	media?: string;
	width: number;
	unit: "rem" | "vw";
}

/**
 * `sizes` for an image shown whole (`object-contain`) in a box of `boxRatio` (width / height)
 * whose widths are `rules`. An image taller than the box fills only part of its width, so the
 * widths shrink by the same factor; otherwise the browser would download a portrait photo about
 * twice as wide as it is shown. An image of unknown size is assumed to fill the box.
 */
export function containedSizes(
	image: Pick<ImageData, "width" | "height">,
	boxRatio: number,
	rules: readonly SizeRule[],
): string {
	const ratio = image.width && image.height ? image.width / image.height : boxRatio;
	const scale = Math.min(1, ratio / boxRatio);
	return rules
		.map(({ media, width, unit }) => {
			const size = `${Number((width * scale).toFixed(2))}${unit}`;
			return media ? `${media} ${size}` : size;
		})
		.join(", ");
}

/** A gallery entry: an image with its `srcset`, or an uploaded video. */
export type GalleryItem =
	| { type: "image"; id: string; image: ImageData }
	| {
			type: "video";
			id: string;
			src: string;
			mime: string;
			width: number | null;
			height: number | null;
			/** The file's alternative text, used as the video's accessible name. */
			label: string;
	  };

type GalleryMedia = Pick<
	Media,
	"documentId" | "url" | "mime" | "width" | "height" | "alternativeText" | "formats" | "updatedAt"
>;

export type MediaFile = GalleryMedia;

/** An image or video view of one uploaded file; `null` for other file types. */
export function mediaItem(
	file: GalleryMedia,
	resolve: (url: string) => string,
): GalleryItem | null {
	if (file.mime.startsWith("image/")) {
		return { type: "image", id: file.documentId, image: imageData(file, resolve) };
	}
	if (file.mime.startsWith("video/")) {
		return {
			type: "video",
			id: file.documentId,
			src: mediaUrl(file.url, file.updatedAt, resolve),
			mime: file.mime,
			width: file.width,
			height: file.height,
			// Blank alternative text counts as none, so the player gets the generic name instead.
			label: file.alternativeText?.trim() ?? "",
		};
	}
	return null;
}

/**
 * Gallery entries for the media of a design: images and videos in order, each file once (the
 * cover is often also in the gallery). Other file types are skipped.
 */
export function galleryItems(
	media: readonly GalleryMedia[],
	resolve: (url: string) => string,
): GalleryItem[] {
	const seen = new Set<string>();
	return media.flatMap((file): GalleryItem[] => {
		if (seen.has(file.documentId)) return [];
		seen.add(file.documentId);
		const item = mediaItem(file, resolve);
		return item ? [item] : [];
	});
}

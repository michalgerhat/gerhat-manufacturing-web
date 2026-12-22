import type { Design, Home, Media } from "@gerhat/cms-types";
import type { DesignCardData } from "#/server/catalog";
import {
	type GalleryItem,
	galleryItems,
	type ImageData,
	imageData,
	mediaItem,
	mediaUrl,
} from "./media";
import { isHttpUrl } from "./paths";
import { type StoreLink, storeLinks } from "./store-links";

/**
 * A block of a dynamic zone as Strapi returns it: Home's zone has every type but the design's Tab
 * (designs and About share all but the design lanes).
 */
export type CmsBlock = NonNullable<Home["blocks"]>[number] | NonNullable<Design["body"]>[number];

/** Where a video block plays from: an uploaded file, or a YouTube/Vimeo embed behind a façade. */
export type VideoSource =
	| {
			type: "file";
			src: string;
			mime: string;
			width: number | null;
			height: number | null;
			/**
			 * From the file's size, which the CMS reads from the file on upload (horizontal while it
			 * has none). The editor's orientation is for embeds only.
			 */
			orientation: VideoOrientation;
			poster: ImageData | null;
			/** The file's alternative text, used as the video's accessible name. */
			label: string;
	  }
	| {
			type: "embed";
			provider: "youtube" | "vimeo";
			/** The video's own page, for the link that works without JavaScript. */
			url: string;
			/** The privacy-friendly player URL, loaded only after the visitor asks for it. */
			embedUrl: string;
			/** Set by the editor (the page can't ask the provider); YouTube Shorts are always vertical. */
			orientation: VideoOrientation;
			poster: ImageData | null;
	  };

export const VIDEO_ORIENTATIONS = ["horizontal", "vertical"] as const;
export type VideoOrientation = (typeof VIDEO_ORIENTATIONS)[number];

export const HERO_MEDIA_POSITIONS = ["right", "left", "above", "below"] as const;
export type HeroMediaPosition = (typeof HERO_MEDIA_POSITIONS)[number];

export const HERO_ALIGNS = ["left", "center"] as const;
export type HeroAlign = (typeof HERO_ALIGNS)[number];

export interface StepItem {
	title: string;
	/** Markdown. */
	body: string | null;
	/** The step's files, each once: none, one, or a carousel's. */
	media: GalleryItem[];
	/** The step's `id` on the page, for links to it (`#anchor`). Unique among the page's anchors. */
	anchor?: string;
}

/** A block ready to render: text trimmed (blank = `null`), URLs checked, media resolved. */
export type Block = {
	key: string;
	/** The block's `id` on the page, for links to it (`#anchor`). Unique among the page's blocks. */
	anchor?: string;
} & (
	| {
			type: "hero";
			heading: string | null;
			text: string | null;
			media: GalleryItem | null;
			/** Where the media sits relative to the text on wide screens. */
			mediaPosition: HeroMediaPosition;
			/** How the heading, text and button line up. */
			align: HeroAlign;
			cta: { label: string; url: string } | null;
	  }
	| { type: "rich-text"; body: string }
	| {
			type: "media-text";
			heading: string | null;
			body: string | null;
			/** The block's files, each once: one, or a carousel's. */
			media: GalleryItem[];
			mediaPosition: "left" | "right";
	  }
	| {
			type: "image";
			image: ImageData;
			/** Edge to edge across the screen, instead of the page column. */
			fullWidth: boolean;
	  }
	| { type: "gallery"; heading: string | null; items: GalleryItem[]; layout: "row" | "carousel" }
	| { type: "video"; heading: string | null; caption: string | null; video: VideoSource }
	| {
			type: "feature-grid";
			heading: string | null;
			/**
			 * Each icon is an uploaded image (often an SVG). `tint`: filled with the accent colour by
			 * its shape; else shown in its own colours.
			 */
			items: { icon: ImageData | null; tint: boolean; title: string; text: string | null }[];
	  }
	| { type: "specs"; heading: string | null; items: { label: string; value: string }[] }
	| { type: "store-cta"; heading: string | null; text: string | null; links: StoreLink[] }
	| { type: "large-heading"; above: string | null; heading: string; below: string | null }
	| { type: "steps"; heading: string | null; items: StepItem[] }
	/**
	 * Starts a tab of a design's body (a divider, not shown itself): see `splitTabs`. Always has an
	 * anchor, its id in `?tab=` and `#anchor` links.
	 */
	| { type: "tab"; label: string }
	| { type: "design-lane"; heading: string | null; designs: DesignCardData[] }
	| {
			type: "rich-design-lane";
			heading: string | null;
			text: string | null;
			/** The image or video beside the cards (a banner above them on phones). */
			media: GalleryItem | null;
			/** Which side of the cards the media is on from `md` up. */
			mediaPosition: "left" | "right";
			designs: DesignCardData[];
			/** A button below the lane. */
			cta: { label: string; url: string } | null;
	  }
);

export interface BlockOptions {
	/** Turns the CMS's (possibly relative) media URLs into absolute ones. */
	resolve: (url: string) => string;
	/** Store buttons for a Store CTA block that has none of its own (the design's links). */
	fallbackStoreLinks?: StoreLink[];
	/**
	 * Cards of the published designs with these documentIds that have a translation in the page's
	 * locale, in the given order. Without it, design lanes (plain and rich) are left out.
	 */
	resolveDesigns?: (documentIds: string[]) => DesignCardData[];
	/** Called for every block left out, with the reason; the page renders without it. */
	onSkip?: (component: string, reason: string) => void;
	/**
	 * The anchors already given out on the page, by blocks mapped in an earlier call (Home's hero
	 * before its blocks). The anchors this call gives out are added, so pass the same set to every
	 * call of one page, in page order, and no two of its blocks or steps share an `id`.
	 */
	anchors?: Set<string>;
}

/** The anchor of a design page's standard content (gallery, text, store buttons). Fixed. */
export const DETAILS_ANCHOR = "details";

/** `id`s the pages use themselves, so no block can take them. */
const RESERVED_ANCHORS = new Set([
	DETAILS_ANCHOR,
	"main",
	"design-get",
	"design-specs",
	"design-tags",
	"design-description",
	"design-related",
	"home-featured-categories",
	"footer-categories",
]);

const text = (value: string | null | undefined) => value?.trim() || null;

/** An anchor made from a label: lower case, without diacritics, words joined by dashes. */
export function anchorFromLabel(label: string): string {
	return (
		label
			.normalize("NFD")
			.replace(/\p{M}/gu, "")
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "") || "tab"
	);
}

/**
 * A CTA target: an http(s) URL, a path on this site or an anchor on the page (`#details`), never
 * `javascript:` or another host (`//host`, or `/\host`, which browsers read the same way).
 */
export function isSafeHref(url: string): boolean {
	return isHttpUrl(url) || /^(\/(?![/\\])|#.)/.test(url);
}

const YOUTUBE_ID = /^[\w-]{11}$/;

/**
 * The player for a YouTube or Vimeo URL (YouTube watch, share, embed and Shorts links; Vimeo
 * video, channel and group links, unlisted ones with their privacy hash), or `null` for any other
 * address. YouTube plays from youtube-nocookie.com and Vimeo with `dnt=1`, so neither
 * sets tracking cookies; both start playing, since the visitor already pressed play.
 */
export function embedFor(
	url: string,
): Omit<Extract<VideoSource, { type: "embed" }>, "type" | "orientation" | "poster"> | null {
	if (!isHttpUrl(url)) return null;
	const { hostname, pathname, searchParams } = new URL(url);
	const host = hostname.replace(/^(www\.|m\.)/, "");
	const segments = pathname.split("/").filter(Boolean);

	let youtubeId: string | null | undefined;
	if (host === "youtu.be") youtubeId = segments[0];
	else if (host === "youtube.com" || host === "youtube-nocookie.com") {
		youtubeId =
			segments[0] === "watch"
				? searchParams.get("v")
				: ["embed", "shorts", "live"].includes(segments[0] ?? "")
					? segments[1]
					: undefined;
	}
	if (youtubeId && YOUTUBE_ID.test(youtubeId)) {
		return {
			provider: "youtube",
			url: `https://www.youtube.com/watch?v=${youtubeId}`,
			embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
		};
	}

	// vimeo.com/{id}[/{hash}], /channels/{name}/{id}, /groups/{name}/videos/{id}, and the player's
	// /video/{id}?h={hash}. Showcases and albums are lists, not one video, so they don't match.
	let vimeoId: string | undefined;
	let hash = searchParams.get("h") ?? undefined;
	if (host === "vimeo.com") {
		const at =
			segments[0] === "channels" ? 2 : segments[0] === "groups" && segments[2] === "videos" ? 3 : 0;
		vimeoId = segments[at];
		hash ??= segments[at + 1];
	} else if (host === "player.vimeo.com" && segments[0] === "video") {
		vimeoId = segments[1];
	}
	if (vimeoId && /^\d+$/.test(vimeoId)) {
		const unlisted = hash && /^[0-9a-f]+$/i.test(hash) ? hash : null;
		return {
			provider: "vimeo",
			url: `https://vimeo.com/${vimeoId}${unlisted ? `/${unlisted}` : ""}`,
			embedUrl: `https://player.vimeo.com/video/${vimeoId}?${unlisted ? `h=${unlisted}&` : ""}autoplay=1&dnt=1`,
		};
	}
	return null;
}

/** A YouTube Shorts link: always a vertical video, whatever the editor's toggle says. */
function isYouTubeShort(url: string): boolean {
	if (!isHttpUrl(url)) return false;
	const { hostname, pathname } = new URL(url);
	return /^(www\.|m\.)?youtube\.com$/.test(hostname) && pathname.startsWith("/shorts/");
}

/**
 * Blocks of a CMS dynamic zone, ready to render. A block of an unknown type, or one without the
 * content it needs (a gallery with no images, a video with no source…), is left out and reported
 * through `onSkip`, so one bad block never breaks the page.
 */
export function toBlocks(
	raw: readonly (CmsBlock | { __component: string; id?: number })[] | null | undefined,
	{ resolve, fallbackStoreLinks = [], resolveDesigns, onSkip, anchors }: BlockOptions,
): Block[] {
	const media = (file: Media | null | undefined) => (file ? mediaItem(file, resolve) : null);
	// A media field's files, each once. A CMS from before the field took several files (the web
	// deployed before it) sends one file, not a list: `flat` takes either.
	const files = (value: readonly Media[] | Media | null | undefined) =>
		galleryItems([value ?? []].flat(), resolve);
	const image = (file: Media | null | undefined) =>
		file?.mime.startsWith("image/") ? imageData(file, resolve) : null;

	// The first block or step with an anchor keeps it, in page order (a Steps block's own before its
	// steps'); a repeated or reserved one is dropped. A tab always gets one: its own, else one made
	// from its label, numbered when that is taken too.
	const given = anchors ?? new Set<string>();
	const isTaken = (anchor: string) => RESERVED_ANCHORS.has(anchor) || given.has(anchor);
	const anchorOf = (value: string | null | undefined, label?: string) => {
		const own = text(value)?.replace(/^#/, "");
		if (own && !/\s/.test(own) && !isTaken(own)) {
			given.add(own);
			return { anchor: own };
		}
		if (label === undefined) return {};
		const base = anchorFromLabel(label);
		let anchor = base;
		for (let n = 2; isTaken(anchor); n++) anchor = `${base}-${n}`;
		given.add(anchor);
		return { anchor };
	};

	const toBlock = (
		entry: CmsBlock | { __component: string; id?: number },
		index: number,
	): Block[] => {
		const block = entry as CmsBlock;
		const key = `${block.__component}:${block.id ?? index}`;
		const skip = (reason: string) => {
			onSkip?.(block.__component, reason);
			return [];
		};

		switch (block.__component) {
			case "blocks.hero": {
				const heading = text(block.heading);
				const body = text(block.text);
				const file = media(block.media);
				const label = text(block.ctaLabel);
				const url = text(block.ctaUrl);
				const cta = label && url && isSafeHref(url) ? { label, url } : null;
				if (!heading && !body && !file && !cta) return skip("empty");
				return [
					{
						key,
						type: "hero",
						heading,
						text: body,
						media: file,
						// Heroes saved before the field existed have none.
						mediaPosition:
							HERO_MEDIA_POSITIONS.find((position) => position === block.mediaPosition) ?? "right",
						align: HERO_ALIGNS.find((align) => align === block.align) ?? "left",
						cta,
					},
				];
			}
			case "blocks.rich-text": {
				const body = text(block.body);
				return body ? [{ key, type: "rich-text", body }] : skip("no text");
			}
			case "blocks.media-text": {
				const heading = text(block.heading);
				const body = text(block.body);
				const file = files(block.media);
				if (!heading && !body && file.length === 0) return skip("empty");
				return [
					{
						key,
						type: "media-text",
						heading,
						body,
						media: file,
						mediaPosition: block.mediaPosition === "right" ? "right" : "left",
					},
				];
			}
			case "blocks.image": {
				const file = image(block.image);
				if (!file) return skip("no image");
				return [{ key, type: "image", image: file, fullWidth: block.fullWidth === true }];
			}
			case "blocks.gallery": {
				// Each file once, as in the design page's gallery (the carousel keys slides by file).
				const items = galleryItems(block.items ?? [], resolve);
				if (items.length === 0) return skip("no images or videos");
				return [
					{
						key,
						type: "gallery",
						heading: text(block.heading),
						items,
						// Anything else (also "grid", the row's name before) is the row.
						layout: block.layout === "carousel" ? "carousel" : "row",
					},
				];
			}
			case "blocks.video": {
				const poster = image(block.poster);
				const file = block.file?.mime.startsWith("video/") ? block.file : null;
				const embedUrl = text(block.embedUrl) ?? "";
				const embed = file ? null : embedFor(embedUrl);
				const chosen = VIDEO_ORIENTATIONS.find((o) => o === block.orientation) ?? "horizontal";
				const video: VideoSource | null = file
					? {
							type: "file",
							src: mediaUrl(file.url, file.updatedAt, resolve),
							mime: file.mime,
							width: file.width,
							height: file.height,
							orientation:
								file.width && file.height && file.height > file.width ? "vertical" : "horizontal",
							poster,
							label: text(file.alternativeText) ?? "",
						}
					: embed
						? {
								type: "embed",
								...embed,
								orientation: isYouTubeShort(embedUrl) ? "vertical" : chosen,
								poster,
							}
						: null;
				if (!video) return skip("no video file or YouTube/Vimeo URL");
				return [
					{ key, type: "video", heading: text(block.heading), caption: text(block.caption), video },
				];
			}
			case "blocks.feature-grid": {
				const items = (block.items ?? []).flatMap((item) => {
					const title = text(item.title);
					// A CMS from before uploaded icons sends a name here, which is ignored.
					const icon =
						typeof item.icon === "object" && item.icon?.mime?.startsWith("image/")
							? imageData(item.icon, resolve)
							: null;
					// On unless switched off (the CMS's default; absent from a CMS from before it).
					const tint = item.tintIcon !== false;
					return title ? [{ icon, tint, title, text: text(item.text) }] : [];
				});
				if (items.length === 0) return skip("no features");
				return [{ key, type: "feature-grid", heading: text(block.heading), items }];
			}
			case "blocks.specs": {
				const items = (block.items ?? []).flatMap((item) => {
					const label = text(item.label);
					const value = text(item.value);
					return label && value ? [{ label, value }] : [];
				});
				if (items.length === 0) return skip("no specs");
				return [{ key, type: "specs", heading: text(block.heading), items }];
			}
			case "blocks.store-cta": {
				const own = storeLinks(block.links);
				const links = own.length > 0 ? own : fallbackStoreLinks;
				if (links.length === 0) return skip("no store links");
				return [
					{ key, type: "store-cta", heading: text(block.heading), text: text(block.text), links },
				];
			}
			case "blocks.large-heading": {
				const heading = text(block.heading);
				if (!heading) return skip("no heading");
				return [
					{
						key,
						type: "large-heading",
						above: text(block.above),
						heading,
						below: text(block.below),
					},
				];
			}
			case "blocks.steps": {
				const items = (block.items ?? []).flatMap((item): StepItem[] => {
					const title = text(item.title);
					// The anchor as the CMS has it: checked below, with the block's own.
					return title
						? [
								{
									title,
									body: text(item.body),
									media: files(item.media),
									anchor: item.anchor ?? undefined,
								},
							]
						: [];
				});
				if (items.length === 0) return skip("no steps");
				return [{ key, type: "steps", heading: text(block.heading), items }];
			}
			case "blocks.design-lane": {
				const designs =
					resolveDesigns?.((block.designs ?? []).map((design) => design.documentId)) ?? [];
				if (designs.length === 0) return skip("no published designs");
				return [{ key, type: "design-lane", heading: text(block.heading), designs }];
			}
			case "blocks.rich-design-lane": {
				const designs =
					resolveDesigns?.((block.designs ?? []).map((design) => design.documentId)) ?? [];
				if (designs.length === 0) return skip("no published designs");
				const label = text(block.ctaLabel);
				const url = text(block.ctaUrl);
				return [
					{
						key,
						type: "rich-design-lane",
						heading: text(block.heading),
						text: text(block.text),
						media: media(block.media),
						mediaPosition: block.mediaPosition === "right" ? "right" : "left",
						designs,
						cta: label && url && isSafeHref(url) ? { label, url } : null,
					},
				];
			}
			case "blocks.tab": {
				const label = text(block.label);
				return label ? [{ key, type: "tab", label }] : skip("no label");
			}
			default:
				return skip("unknown block type");
		}
	};

	return (raw ?? []).flatMap((entry, index) =>
		toBlock(entry, index).map((block) => {
			const own = anchorOf(
				(entry as Partial<CmsBlock>).anchor,
				block.type === "tab" ? block.label : undefined,
			);
			if (block.type !== "steps") return { ...block, ...own };
			const items = block.items.map(({ anchor, ...item }) => ({ ...item, ...anchorOf(anchor) }));
			return { ...block, ...own, items };
		}),
	);
}

/** A tab of a design's body: its blocks, under its label. */
export interface DesignTab {
	/** The tab's anchor: its value in `?tab=` and its `id` on the page. */
	id: string;
	label: string;
	blocks: Block[];
}

/**
 * A design's body split at its Tab blocks: the blocks before the first Tab (`intro`, always
 * shown), then each Tab with the blocks after it up to the next one. A tab without blocks is left
 * out and reported through `onSkip`. A single tab left is no choice to offer: its blocks join the
 * intro, with no tabs, the first one taking the tab's anchor unless it has its own, so a link to
 * the tab (`#id`) still lands there.
 */
export function splitTabs(
	blocks: readonly Block[],
	onSkip?: (component: string, reason: string) => void,
): { intro: Block[]; tabs: DesignTab[] } {
	const intro: Block[] = [];
	const all: DesignTab[] = [];
	for (const block of blocks) {
		if (block.type === "tab") {
			all.push({
				id: block.anchor ?? anchorFromLabel(block.label),
				label: block.label,
				blocks: [],
			});
		} else {
			(all.at(-1)?.blocks ?? intro).push(block);
		}
	}
	const tabs = all.filter((tab) => {
		if (tab.blocks.length === 0) onSkip?.("blocks.tab", `"${tab.label}" has no blocks`);
		return tab.blocks.length > 0;
	});
	const [only] = tabs;
	if (tabs.length === 1 && only) {
		const [first, ...rest] = only.blocks;
		return {
			intro: first ? [...intro, { ...first, anchor: first.anchor ?? only.id }, ...rest] : intro,
			tabs: [],
		};
	}
	return { intro, tabs };
}

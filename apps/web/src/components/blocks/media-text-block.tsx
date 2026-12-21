import { useId, useRef } from "react";
import { DesignGallery } from "#/components/design/design-gallery";
import { Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { SizeRule } from "#/lib/media";
import { BlockMedia } from "./block-media";
import { blockHeadingClass } from "./block-section";

export interface MediaTextBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "media-text" }>;
	/** Names the lightbox when the block has no heading (the page's title). */
	title: string;
	priority?: boolean;
}

/**
 * The carousel's width beside the text (half the page column), or without text as wide as a
 * Gallery block's carousel (`max-w-4xl`).
 */
const CAROUSEL_SIZES: readonly SizeRule[] = [
	{ media: "(min-width: 80rem)", width: 38, unit: "rem" },
	{ media: "(min-width: 48rem)", width: 46, unit: "vw" },
	{ width: 92, unit: "vw" },
];
const CAROUSEL_SIZES_ALONE: readonly SizeRule[] = [
	{ media: "(min-width: 61rem)", width: 56, unit: "rem" },
	{ width: 92, unit: "vw" },
];

/**
 * An image or video beside a heading and Markdown text, on the side the owner chose; several
 * files are a carousel with thumbnails, like a design's gallery. On narrow screens the media goes
 * first and the text follows. An image opens full size in a lightbox, unless a single one has no
 * text beside it.
 */
export function MediaTextBlock({ locale, block, title, priority = false }: MediaTextBlockProps) {
	const id = useId();
	const lightboxRef = useRef<LightboxHandle>(null);
	const rootRef = useRef<HTMLDivElement>(null);
	const [single] = block.media.length === 1 ? block.media : [];
	const carousel = block.media.length > 1;
	const image = single?.type === "image" ? single : null;
	const name = block.heading ?? title;
	const Wrapper = block.heading ? "section" : "div";
	const hasText = block.heading !== null || block.body !== null;
	const mediaSide = block.mediaPosition === "right" && "md:order-last";
	return (
		<Wrapper
			ref={rootRef}
			aria-labelledby={block.heading ? id : undefined}
			className={cn(
				"grid items-center gap-x-12 gap-y-6",
				block.media.length > 0 && hasText && "md:grid-cols-2",
			)}
		>
			{carousel && (
				<div className={cn("min-w-0", mediaSide, !hasText && "mx-auto w-full max-w-4xl")}>
					<DesignGallery
						locale={locale}
						title={name}
						items={block.media}
						aboveFold={priority}
						stageSizes={hasText ? CAROUSEL_SIZES : CAROUSEL_SIZES_ALONE}
					/>
				</div>
			)}
			{single && (
				<BlockMedia
					locale={locale}
					media={single}
					sizes={hasText ? "(min-width: 80rem) 38rem, (min-width: 48rem) 46vw, 92vw" : "92vw"}
					priority={priority}
					fitScreen
					onOpen={image && hasText ? () => lightboxRef.current?.open(0) : undefined}
					alt={image ? image.image.alt || name : undefined}
					className={cn("bg-surface-muted", mediaSide)}
				/>
			)}
			{image && hasText && (
				<Lightbox
					ref={lightboxRef}
					locale={locale}
					title={name}
					items={[image]}
					sourceFor={() => rootRef.current?.querySelector("button img") ?? null}
				/>
			)}
			{hasText && (
				<div>
					{block.heading && (
						<h2 id={id} className={blockHeadingClass}>
							{block.heading}
						</h2>
					)}
					{block.body && (
						<Markdown className={cn(block.heading && "mt-4")} headingLevel={block.heading ? 2 : 1}>
							{block.body}
						</Markdown>
					)}
				</div>
			)}
		</Wrapper>
	);
}

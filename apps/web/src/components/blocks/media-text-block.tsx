import { useId, useRef } from "react";
import { Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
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
 * An image or video beside a heading and Markdown text, on the side the owner chose. On narrow
 * screens the media goes first and the text follows. The image opens full size in a lightbox,
 * unless it has no text beside it.
 */
export function MediaTextBlock({ locale, block, title, priority = false }: MediaTextBlockProps) {
	const id = useId();
	const lightboxRef = useRef<LightboxHandle>(null);
	const rootRef = useRef<HTMLDivElement>(null);
	const image = block.media?.type === "image" ? block.media : null;
	const name = block.heading ?? title;
	const Wrapper = block.heading ? "section" : "div";
	const hasText = block.heading !== null || block.body !== null;
	return (
		<Wrapper
			ref={rootRef}
			aria-labelledby={block.heading ? id : undefined}
			className={cn(
				"grid items-center gap-x-12 gap-y-6",
				block.media && hasText && "md:grid-cols-2",
			)}
		>
			{block.media && (
				<BlockMedia
					locale={locale}
					media={block.media}
					sizes={hasText ? "(min-width: 80rem) 38rem, (min-width: 48rem) 46vw, 92vw" : "92vw"}
					priority={priority}
					fitScreen
					onOpen={image && hasText ? () => lightboxRef.current?.open(0) : undefined}
					alt={image ? image.image.alt || name : undefined}
					className={cn("bg-surface-muted", block.mediaPosition === "right" && "md:order-last")}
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

import { useId } from "react";
import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { BlockMedia } from "./block-media";
import { blockHeadingClass } from "./block-section";

export interface MediaTextBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "media-text" }>;
	priority?: boolean;
}

/**
 * An image or video beside a heading and Markdown text, on the side the owner chose. On narrow
 * screens the media goes first and the text follows.
 */
export function MediaTextBlock({ locale, block, priority = false }: MediaTextBlockProps) {
	const id = useId();
	const Wrapper = block.heading ? "section" : "div";
	const hasText = block.heading !== null || block.body !== null;
	return (
		<Wrapper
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
					className={cn("bg-surface-muted", block.mediaPosition === "right" && "md:order-last")}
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

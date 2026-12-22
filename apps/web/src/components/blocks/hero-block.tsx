import { useRef } from "react";
import { Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import { Button } from "#/components/ui/button";
import { ExternalLinkIcon } from "#/icons";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { isHttpUrl } from "#/lib/paths";
import { BlockMedia } from "./block-media";

export type HeroBlockData = Extract<Block, { type: "hero" }>;

export interface HeroBlockProps {
	locale: Locale;
	block: HeroBlockData;
	/** 1 when the hero opens the page and its heading is the page title; 2 elsewhere. */
	headingLevel?: 1 | 2;
	priority?: boolean;
	/** Names the lightbox when the block has no heading (the page's title). */
	title?: string;
}

const SIDE_SIZES = "(min-width: 80rem) 44rem, (min-width: 64rem) 55vw, 92vw";
const FULL_SIZES = "(min-width: 80rem) 76rem, 92vw";

/**
 * A large heading with a short text and a call to action (each optional), with an image or video
 * where the owner placed it (`mediaPosition`). Beside the text (left or right) on wide screens,
 * below it on narrow ones; above or below the text at every width. Without media the heading runs
 * across the page column (the text below it keeps a readable width). The text lines up as the owner
 * chose (`align`); on phones the button is always centred. An image beside the text opens full size in a lightbox.
 */
export function HeroBlock({
	locale,
	block,
	headingLevel = 2,
	priority = false,
	title = "",
}: HeroBlockProps) {
	const lightboxRef = useRef<LightboxHandle>(null);
	const rootRef = useRef<HTMLDivElement>(null);
	const Heading = headingLevel === 1 ? "h1" : "h2";
	const external = block.cta !== null && isHttpUrl(block.cta.url);
	const { media, mediaPosition } = block;
	const name = block.heading ?? title;
	const centered = block.align === "center";
	const hasText = block.heading !== null || block.text !== null || block.cta !== null;
	const beside =
		media !== null && hasText && (mediaPosition === "left" || mediaPosition === "right");
	const image = media?.type === "image" ? media : null;
	// Only an image beside the text opens: above, below or alone it already has the full width.
	const opens = image !== null && beside;
	const mediaElement = media && (
		<BlockMedia
			locale={locale}
			media={media}
			sizes={beside ? SIDE_SIZES : FULL_SIZES}
			priority={priority}
			fitScreen
			onOpen={opens ? () => lightboxRef.current?.open(0) : undefined}
			alt={image ? image.image.alt || name : undefined}
			className={cn("bg-surface-muted", mediaPosition === "left" && "lg:order-first")}
		/>
	);
	return (
		<div
			ref={rootRef}
			className={cn(
				"grid items-center gap-x-12 gap-y-8",
				beside && mediaPosition === "right" && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
				beside && mediaPosition === "left" && "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
			)}
		>
			{mediaPosition === "above" && mediaElement}
			{hasText && (
				<div
					className={cn(
						// Without media the heading may run across the page column; with media above or below,
						// the text keeps to a readable width.
						media !== null && !beside && "max-w-3xl",
						centered && "text-center",
						centered && media !== null && !beside && "mx-auto",
						"*:first:mt-0",
					)}
				>
					{block.heading && (
						<Heading className="text-4xl font-semibold tracking-tight sm:text-5xl">
							{block.heading}
						</Heading>
					)}
					{block.text && (
						<p
							className={cn(
								"mt-5 text-lg text-pretty whitespace-pre-line text-ink-muted",
								// Lines of text stay readable even when the heading runs wider.
								media === null && "max-w-3xl",
								media === null && centered && "mx-auto",
							)}
						>
							{block.text}
						</p>
					)}
					{block.cta && (
						<div className="mt-8 max-md:text-center">
							<Button asChild>
								<a href={block.cta.url}>
									{block.cta.label}
									{external && <ExternalLinkIcon size={18} />}
								</a>
							</Button>
						</div>
					)}
				</div>
			)}
			{mediaPosition !== "above" && mediaElement}
			{opens && (
				<Lightbox
					ref={lightboxRef}
					locale={locale}
					title={name}
					items={[image]}
					sourceFor={() => rootRef.current?.querySelector("button img") ?? null}
				/>
			)}
		</div>
	);
}

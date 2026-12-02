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
}

const SIDE_SIZES = "(min-width: 80rem) 44rem, (min-width: 64rem) 55vw, 92vw";
const FULL_SIZES = "(min-width: 80rem) 76rem, 92vw";

/**
 * A large heading with a short text and an optional call to action, with an image or video
 * where the owner placed it (`mediaPosition`). Beside the text (left or right) on wide screens,
 * below it on narrow ones; above or below the text at every width.
 */
export function HeroBlock({ locale, block, headingLevel = 2, priority = false }: HeroBlockProps) {
	const Heading = headingLevel === 1 ? "h1" : "h2";
	const external = block.cta !== null && isHttpUrl(block.cta.url);
	const { media, mediaPosition } = block;
	const beside = media !== null && (mediaPosition === "left" || mediaPosition === "right");
	const mediaElement = media && (
		<BlockMedia
			locale={locale}
			media={media}
			sizes={beside ? SIDE_SIZES : FULL_SIZES}
			priority={priority}
			className={cn("bg-surface-muted", mediaPosition === "left" && "lg:order-first")}
		/>
	);
	return (
		<div
			className={cn(
				"grid items-center gap-x-12 gap-y-8",
				beside && mediaPosition === "right" && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
				beside && mediaPosition === "left" && "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
			)}
		>
			{mediaPosition === "above" && mediaElement}
			<div className={cn(!beside && "max-w-3xl")}>
				<Heading className="text-4xl font-semibold tracking-tight sm:text-5xl">
					{block.heading}
				</Heading>
				{block.text && (
					<p className="mt-5 text-lg text-pretty whitespace-pre-line text-ink-muted">
						{block.text}
					</p>
				)}
				{block.cta && (
					<Button asChild className="mt-8">
						<a href={block.cta.url}>
							{block.cta.label}
							{external && <ExternalLinkIcon size={18} />}
						</a>
					</Button>
				)}
			</div>
			{mediaPosition !== "above" && mediaElement}
		</div>
	);
}

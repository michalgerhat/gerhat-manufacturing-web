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

/**
 * A large heading with a short text and an optional call to action, beside an image or video on
 * wide screens and above it on narrow ones.
 */
export function HeroBlock({ locale, block, headingLevel = 2, priority = false }: HeroBlockProps) {
	const Heading = headingLevel === 1 ? "h1" : "h2";
	const external = block.cta !== null && isHttpUrl(block.cta.url);
	return (
		<div
			className={cn(
				"grid items-center gap-x-12 gap-y-8",
				block.media && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
			)}
		>
			<div className={cn(!block.media && "max-w-3xl")}>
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
			{block.media && (
				<BlockMedia
					locale={locale}
					media={block.media}
					sizes="(min-width: 80rem) 44rem, (min-width: 64rem) 55vw, 92vw"
					priority={priority}
					className="bg-surface-muted"
				/>
			)}
		</div>
	);
}

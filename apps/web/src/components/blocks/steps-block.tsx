import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import { BlockMedia } from "./block-media";
import { BlockSection } from "./block-section";

export interface StepsBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "steps" }>;
}

/**
 * Numbered steps on a timeline: each with a title, Markdown text and an optional image in a narrow
 * column right beside it (below it on narrow screens). The list is an `<ol>`, so the numbers are also in the markup.
 */
export function StepsBlock({ locale, block }: StepsBlockProps) {
	// Under the block's h2, or in its place when it has none, so the outline skips no level.
	const ItemHeading = block.heading ? "h3" : "h2";
	return (
		<BlockSection heading={block.heading}>
			<ol className="flex flex-col">
				{block.items.map((step, index) => (
					<li
						// Titles can repeat; the position is the stable identity.
						// biome-ignore lint/suspicious/noArrayIndexKey: list is static
						key={index}
						className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 pb-10 last:pb-0 sm:gap-x-6"
					>
						{/* The timeline: a line from this step's number down to the next one. */}
						{index < block.items.length - 1 && (
							<span
								aria-hidden="true"
								className="absolute start-5 top-10 bottom-0 w-px -translate-x-1/2 bg-line-strong rtl:translate-x-1/2"
							/>
						)}
						<span
							aria-hidden="true"
							className="relative inline-flex size-10 items-center justify-center rounded-full bg-accent font-semibold text-white tabular-nums"
						>
							{index + 1}
						</span>
						<div
							className={cn(
								"grid items-start gap-x-8 gap-y-4 pt-1.5",
								step.media && "md:grid-cols-[minmax(0,32rem)_minmax(0,18rem)]",
							)}
						>
							<div>
								<ItemHeading className="text-lg font-semibold">
									<span className="sr-only">
										{m.block_steps_step({ index: index + 1 }, { locale })}:{" "}
									</span>
									{step.title}
								</ItemHeading>
								{step.body && (
									<Markdown className="mt-2 text-ink-muted" headingLevel={block.heading ? 3 : 2}>
										{step.body}
									</Markdown>
								)}
							</div>
							{step.media && (
								<BlockMedia
									locale={locale}
									media={step.media}
									sizes="(min-width: 48rem) 18rem, 80vw"
									className="bg-surface-muted"
								/>
							)}
						</div>
					</li>
				))}
			</ol>
		</BlockSection>
	);
}

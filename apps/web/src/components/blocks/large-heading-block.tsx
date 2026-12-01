import type { Block } from "#/lib/blocks";

export interface LargeHeadingBlockProps {
	block: Extract<Block, { type: "large-heading" }>;
}

/** Text made only of punctuation, like a quotation mark. */
const isMark = (text: string) => /^\p{P}+$/u.test(text);

/**
 * Three lines of large centred text, no media: a short line above, the heading (`h2`) and a line
 * below. For a quote the owner puts “ above, the quote in the heading and the author below. A
 * line above made only of punctuation shows as a large accent mark, hidden from screen readers.
 */
export function LargeHeadingBlock({ block }: LargeHeadingBlockProps) {
	return (
		<div className="mx-auto flex max-w-4xl flex-col items-center text-center">
			{block.above &&
				(isMark(block.above) ? (
					<span aria-hidden="true" className="text-6xl leading-none font-semibold text-accent">
						{block.above}
					</span>
				) : (
					<p className="font-semibold text-accent">{block.above}</p>
				))}
			<h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance whitespace-pre-line sm:text-4xl">
				{block.heading}
			</h2>
			{block.below && <p className="mt-5 text-lg text-ink-muted">{block.below}</p>}
		</div>
	);
}

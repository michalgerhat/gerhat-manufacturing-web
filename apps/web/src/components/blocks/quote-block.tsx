import type { Block } from "#/lib/blocks";

export interface QuoteBlockProps {
	block: Extract<Block, { type: "quote" }>;
}

/** A pull quote with its author and their role, centred. */
export function QuoteBlock({ block }: QuoteBlockProps) {
	return (
		<figure className="mx-auto flex max-w-3xl flex-col items-center text-center">
			<span aria-hidden="true" className="text-6xl leading-none font-semibold text-accent">
				“
			</span>
			<blockquote className="mt-2 text-2xl font-medium text-balance whitespace-pre-line sm:text-3xl">
				<p>{block.quote}</p>
			</blockquote>
			{block.author && (
				<figcaption className="mt-6 text-ink-muted">
					<span className="font-semibold text-ink">{block.author}</span>
					{block.role && <span>, {block.role}</span>}
				</figcaption>
			)}
		</figure>
	);
}

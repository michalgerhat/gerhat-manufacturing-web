import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";

export interface RichTextBlockProps {
	block: Extract<Block, { type: "rich-text" }>;
}

/**
 * Long-form Markdown in a readable column (`markdown`: up to 70 characters wide), centred on the
 * page like the other blocks; the text in it stays left-aligned. It has no heading of its own, so
 * its headings start at `h2`.
 */
export function RichTextBlock({ block }: RichTextBlockProps) {
	return (
		<Markdown headingLevel={1} className="mx-auto">
			{block.body}
		</Markdown>
	);
}

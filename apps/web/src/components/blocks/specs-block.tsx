import { SpecList } from "#/components/project/spec-list";
import type { Block } from "#/lib/blocks";
import { BlockSection } from "./block-section";

export interface SpecsBlockProps {
	block: Extract<Block, { type: "specs" }>;
}

/** Key/value specifications, in a readable column. */
export function SpecsBlock({ block }: SpecsBlockProps) {
	return (
		<BlockSection heading={block.heading} className="max-w-2xl">
			<SpecList specs={block.items} />
		</BlockSection>
	);
}

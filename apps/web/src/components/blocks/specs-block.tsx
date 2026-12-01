import { SpecList } from "#/components/project/spec-list";
import type { Block } from "#/lib/blocks";
import { BlockSection } from "./block-section";

export interface SpecsBlockProps {
	block: Extract<Block, { type: "specs" }>;
}

/** Key/value specifications, centred and only as wide as they need to be. */
export function SpecsBlock({ block }: SpecsBlockProps) {
	return (
		<BlockSection heading={block.heading} headingClassName="text-center">
			<SpecList specs={block.items} fit className="mx-auto" />
		</BlockSection>
	);
}

import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { BlockSection } from "./block-section";
import { LaneTrack, laneVars } from "./lane-track";

export type DesignLaneBlockData = Extract<Block, { type: "design-lane" }>;

export interface DesignLaneBlockProps {
	locale: Locale;
	block: DesignLaneBlockData;
	/** The lane opens the page: its first cover loads with high priority. */
	priority?: boolean;
}

/**
 * A titled row of hand-picked designs: a sideways-scrolling row from `sm` up, a column of the
 * first four on phones (see `LaneTrack`).
 */
export function DesignLaneBlock({ locale, block, priority = false }: DesignLaneBlockProps) {
	return (
		<BlockSection heading={block.heading} className={laneVars}>
			<LaneTrack locale={locale} designs={block.designs} priority={priority} />
		</BlockSection>
	);
}

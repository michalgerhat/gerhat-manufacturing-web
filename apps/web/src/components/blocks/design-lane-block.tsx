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
 * A row (with an optional title) of hand-picked designs: a sideways-scrolling row from `md` up, a grid of the
 * first four below it (see `LaneTrack`).
 */
export function DesignLaneBlock({ locale, block, priority = false }: DesignLaneBlockProps) {
	return (
		<BlockSection heading={block.heading} className={laneVars}>
			<LaneTrack
				locale={locale}
				designs={block.designs}
				priority={priority}
				cardHeadingLevel={block.heading ? 3 : 2}
			/>
		</BlockSection>
	);
}

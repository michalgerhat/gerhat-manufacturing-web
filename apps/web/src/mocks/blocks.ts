import type { Locale } from "@gerhat/cms-types";
import type { Block } from "#/lib/blocks";
import { projectPageFixture } from "./project";

/** The halo fixture project's blocks in a locale, for stories. */
export function blocksFixture(locale: Locale = "en"): Block[] {
	return projectPageFixture(locale, "halo-project").blocks;
}

/** The halo fixture project's block of one type, for that block's stories. */
export function blockFixture<T extends Block["type"]>(
	type: T,
	locale: Locale = "en",
): Extract<Block, { type: T }> {
	const block = blocksFixture(locale).find((candidate) => candidate.type === type);
	if (!block) throw new Error(`No ${type} block in the halo fixture`);
	return block as Extract<Block, { type: T }>;
}

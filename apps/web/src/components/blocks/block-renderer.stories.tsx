import { expect, within } from "storybook/test";
import { blocksFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { BlockRenderer } from "./block-renderer";

const meta = preview.meta({
	title: "Blocks/BlockRenderer",
	component: BlockRenderer,
	args: { locale: "en", blocks: blocksFixture(), title: "[en] Halo project", aboveFold: true },
});

/** Every block type once, in the halo fixture's order. */
export const AllBlocks = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			canvas.getByRole("heading", { level: 2, name: "[en] Hero heading" }),
		).toBeVisible();
		await expect(canvas.getByRole("region", { name: "[en] Get it" })).toBeVisible();
	},
});

export const Czech = meta.story({ args: { locale: "cs", blocks: blocksFixture("cs") } });

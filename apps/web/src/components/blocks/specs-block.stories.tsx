import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { SpecsBlock } from "./specs-block";

const meta = preview.meta({
	title: "Blocks/Specs",
	component: SpecsBlock,
	args: { block: blockFixture("specs") },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Specs" });
		await expect(within(region).getAllByRole("definition")).toHaveLength(2);
	},
});

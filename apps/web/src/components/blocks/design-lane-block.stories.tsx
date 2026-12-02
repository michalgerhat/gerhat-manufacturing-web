import { expect, within } from "storybook/test";
import { designLaneFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { DesignLaneBlock } from "./design-lane-block";

const block = designLaneFixture("en");

const meta = preview.meta({
	title: "Blocks/DesignLane",
	component: DesignLaneBlock,
	parameters: { layout: "padded" },
	args: { locale: "en", block },
});

/** One line that scrolls sideways. */
export const Desktop = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent(block.heading);
		await expect(canvas.getAllByRole("article")).toHaveLength(block.designs.length);
	},
});

/** A column of the first four designs. */
export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Short = meta.story({
	args: { block: { ...block, designs: block.designs.slice(0, 2) } },
});

export const Czech = meta.story({ args: { locale: "cs", block: designLaneFixture("cs") } });

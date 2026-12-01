import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { LargeHeadingBlock } from "./large-heading-block";

const block = blockFixture("large-heading");

const meta = preview.meta({
	title: "Blocks/LargeHeading",
	component: LargeHeadingBlock,
	args: { block },
});

/** A quote: “ above, the quote as the heading, the author below. */
export const Quote = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 2, name: "[en] Quote text." })).toBeVisible();
		await expect(canvas.getByText("Author")).toBeVisible();
	},
});

/** A statement with a short line of text above it. */
export const Statement = meta.story({
	args: {
		block: {
			...block,
			above: "[en] Above",
			heading: "[en] A large heading that runs over more than one line on narrow screens",
			below: "[en] Below",
		},
	},
});

export const HeadingOnly = meta.story({ args: { block: { ...block, above: null, below: null } } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

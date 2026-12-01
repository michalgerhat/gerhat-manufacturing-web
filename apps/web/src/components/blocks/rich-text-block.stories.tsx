import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { RichTextBlock } from "./rich-text-block";

const meta = preview.meta({
	title: "Blocks/RichText",
	component: RichTextBlock,
	args: { block: blockFixture("rich-text") },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		// Without a block heading, the Markdown's headings start at h2.
		await expect(
			within(canvasElement).getByRole("heading", { level: 2, name: "[en] Heading" }),
		).toBeVisible();
	},
});

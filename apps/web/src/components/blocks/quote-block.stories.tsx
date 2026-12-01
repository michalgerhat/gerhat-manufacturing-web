import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { QuoteBlock } from "./quote-block";

const block = blockFixture("quote");

const meta = preview.meta({
	title: "Blocks/Quote",
	component: QuoteBlock,
	args: { block },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("[en] Quote text.")).toBeVisible();
	},
});

export const WithRole = meta.story({ args: { block: { ...block, role: "[en] Role" } } });

export const Anonymous = meta.story({ args: { block: { ...block, author: null } } });

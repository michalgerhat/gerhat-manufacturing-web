import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { StepsBlock } from "./steps-block";

const block = blockFixture("steps");

const meta = preview.meta({
	title: "Blocks/Steps",
	component: StepsBlock,
	args: { title: "Page title", locale: "en", block },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
		await expect(
			canvas.getByRole("heading", { level: 3, name: "Step 2: [en] Step 2" }),
		).toBeVisible();
	},
});

export const WithoutMedia = meta.story({
	args: { block: { ...block, items: block.items.map((step) => ({ ...step, media: null })) } },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

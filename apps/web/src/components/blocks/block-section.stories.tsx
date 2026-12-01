import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { BlockSection } from "./block-section";

const meta = preview.meta({
	title: "Blocks/BlockSection",
	component: BlockSection,
	args: { heading: "[en] Block heading", children: <p>[en] Block content.</p> },
});

/** With a heading, the block is a region named by its h2. */
export const WithHeading = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Block heading" });
		await expect(within(region).getByRole("heading", { level: 2 })).toBeVisible();
	},
});

/** Without one, it is a plain container: no unnamed region. */
export const WithoutHeading = meta.story({
	args: { heading: null },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByRole("region")).toBeNull();
		await expect(canvas.getByText("[en] Block content.")).toBeVisible();
	},
});

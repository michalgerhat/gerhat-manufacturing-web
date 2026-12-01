import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { GalleryBlock } from "./gallery-block";

const block = blockFixture("gallery");

const meta = preview.meta({
	title: "Blocks/Gallery",
	component: GalleryBlock,
	args: { locale: "en", block, title: "[en] Halo project" },
});

export const Grid = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Gallery" });
		await expect(within(region).getAllByRole("img")).toHaveLength(3);
	},
});

export const Carousel = meta.story({
	args: { block: { ...block, layout: "carousel" } },
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("button", { name: "Open image 1 full size" }),
		).toBeVisible();
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

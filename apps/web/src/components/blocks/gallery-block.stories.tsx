import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { GalleryBlock } from "./gallery-block";

const block = blockFixture("gallery");

const meta = preview.meta({
	title: "Blocks/Gallery",
	component: GalleryBlock,
	args: { locale: "en", block, title: "[en] Halo design" },
});

/** One row: every file at its own aspect ratio, all at one height, on a single line. */
export const Row = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Gallery" });
		const images = within(region).getAllByRole("img");
		await expect(images).toHaveLength(3);
		const boxes = images.map((image) => image.getBoundingClientRect());
		const first = boxes[0] as DOMRect;
		for (const [index, box] of boxes.entries()) {
			const image = images[index] as HTMLImageElement;
			await expect(box.height).toBeCloseTo(first.height, 0);
			await expect(box.top).toBeCloseTo(first.top, 0);
			await expect(box.width / box.height).toBeCloseTo(image.width / image.height, 1);
		}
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

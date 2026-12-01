import { expect, within } from "storybook/test";
import { mediaItem } from "#/lib/media";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { BlockMedia } from "./block-media";

const image = mediaItem(placeholderMedia("block-media", 1600, 900), (url) => url);
if (!image) throw new Error("placeholder is not an image");

const meta = preview.meta({
	title: "Blocks/BlockMedia",
	component: BlockMedia,
	args: { locale: "en", media: image, sizes: "100vw" },
});

export const Image = meta.story({
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("img", { name: "Placeholder block-media" }),
		).toBeVisible();
	},
});

/** An uploaded video without alternative text is named generically. */
export const Video = meta.story({
	args: {
		media: {
			type: "video",
			id: "video",
			src: "/placeholder.mp4",
			mime: "video/mp4",
			width: 1600,
			height: 900,
			label: "",
		},
	},
	play: async ({ canvasElement }) => {
		const video = canvasElement.querySelector("video");
		await expect(video).toHaveAttribute("aria-label", "Video");
		await expect(video).toHaveAttribute("preload", "metadata");
	},
});

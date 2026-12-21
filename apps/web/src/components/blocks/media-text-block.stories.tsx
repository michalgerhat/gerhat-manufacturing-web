import { expect, within } from "storybook/test";
import { galleryItems } from "#/lib/media";
import { blockFixture } from "#/mocks/blocks";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { MediaTextBlock } from "./media-text-block";

const block = blockFixture("media-text");

const meta = preview.meta({
	title: "Blocks/MediaText",
	component: MediaTextBlock,
	args: { locale: "en", block, title: "[en] Halo design" },
});

export const MediaRight = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("region", { name: "[en] Media + text" })).toBeVisible();
		await expect(canvas.getByRole("heading", { level: 3, name: "[en] Heading" })).toBeVisible();
	},
});

export const MediaLeft = meta.story({ args: { block: { ...block, mediaPosition: "left" } } });

export const WithoutHeading = meta.story({ args: { block: { ...block, heading: null } } });

const several = [
	...block.media,
	...galleryItems(
		[placeholderMedia("media-text-b", 1600, 900), placeholderMedia("media-text-c", 900, 1200)],
		(url) => url,
	),
];

/** Several files beside the text: a carousel with thumbnails, like a design's gallery. */
export const Carousel = meta.story({
	args: { block: { ...block, media: several } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const carousel = canvas.getByRole("region", { name: "Gallery: [en] Media + text" });
		await expect(within(carousel).getAllByRole("group", { name: /of 3$/ })).toHaveLength(3);
	},
});

export const CarouselWithoutText = meta.story({
	args: { block: { ...block, heading: null, body: null, media: several } },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

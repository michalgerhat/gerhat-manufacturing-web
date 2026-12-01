import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { MediaTextBlock } from "./media-text-block";

const block = blockFixture("media-text");

const meta = preview.meta({
	title: "Blocks/MediaText",
	component: MediaTextBlock,
	args: { locale: "en", block, title: "[en] Halo project" },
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

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

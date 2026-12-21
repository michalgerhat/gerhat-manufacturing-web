import { expect } from "storybook/test";
import { imageData } from "#/lib/media";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { ImageBlock } from "./image-block";

const image = imageData(placeholderMedia("image", 1920, 1080), (url) => url);
const small = imageData(placeholderMedia("image-small", 300, 200), (url) => url);

const meta = preview.meta({
	title: "Blocks/Image",
	component: ImageBlock,
	args: {
		locale: "en",
		title: "Page title",
		block: { key: "image", type: "image", image, fullWidth: false },
	},
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="@container">
				<div className="page-container">
					<Story />
				</div>
			</div>
		),
	],
});

/** Within the page column. It stands alone, so there is no lightbox to open. */
export const Contained = meta.story({
	play: async ({ canvasElement }) => {
		const box = canvasElement.querySelector("img")?.getBoundingClientRect();
		await expect(box?.left).toBeGreaterThan(0);
		await expect(canvasElement.querySelector("button")).toBeNull();
	},
});

/** A tall image gets narrower instead of taller than the screen. */
export const Tall = meta.story({
	args: {
		block: {
			key: "image",
			type: "image",
			image: imageData(placeholderMedia("image-tall", 1200, 2400), (url) => url),
			fullWidth: false,
		},
	},
	play: async ({ canvasElement }) => {
		const box = canvasElement.querySelector("img")?.getBoundingClientRect();
		await expect(box?.height).toBeLessThanOrEqual(Math.max(320, window.innerHeight - 160) + 1);
		await expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(0.5, 1);
	},
});

/** Edge to edge across the screen. */
export const FullWidth = meta.story({
	args: { block: { key: "image", type: "image", image, fullWidth: true } },
	play: async ({ canvasElement }) => {
		const box = canvasElement.querySelector("img")?.getBoundingClientRect();
		await expect(box?.left).toBeCloseTo(0, 0);
		await expect(box?.width).toBeCloseTo(document.documentElement.clientWidth, 0);
	},
});

/** A small image keeps its size, centred. */
export const Small = meta.story({
	args: { block: { key: "image", type: "image", image: small, fullWidth: false } },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("img")?.getBoundingClientRect().width).toBe(300);
	},
});

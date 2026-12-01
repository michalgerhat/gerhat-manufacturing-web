import { expect, within } from "storybook/test";
import { imageData } from "#/lib/media";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { CmsImage } from "./cms-image";

const image = imageData(placeholderMedia("story", 1200, 900), (url) => url);

const meta = preview.meta({
	title: "UI/CmsImage",
	component: CmsImage,
	parameters: { layout: "padded" },
	args: { image, sizes: "20rem", style: { maxWidth: "20rem", height: "auto" } },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const img = within(canvasElement).getByRole("img", { name: "Placeholder story" });
		await expect(img).toHaveAttribute("width", "1200");
		await expect(img).toHaveAttribute("height", "900");
		await expect(img).not.toHaveAttribute("loading");
	},
});

export const HighPriority = meta.story({
	args: { loading: "high" },
	play: async ({ canvasElement }) => {
		const img = within(canvasElement).getByRole("img");
		await expect(img).toHaveAttribute("fetchpriority", "high");
		await expect(img).not.toHaveAttribute("loading");
	},
});

export const Lazy = meta.story({
	args: { loading: "lazy" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole("img")).toHaveAttribute("loading", "lazy");
	},
});

export const Decorative = meta.story({
	args: { alt: "" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole("presentation")).toHaveAttribute("alt", "");
	},
});

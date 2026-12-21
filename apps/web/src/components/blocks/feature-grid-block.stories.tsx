import { expect, within } from "storybook/test";
import { imageData } from "#/lib/media";
import { blockFixture } from "#/mocks/blocks";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { FeatureGridBlock } from "./feature-grid-block";

const block = blockFixture("feature-grid");

const placeholderImage = (name: string, width: number, height: number) =>
	imageData(placeholderMedia(name, width, height), (url) => url);

const meta = preview.meta({
	title: "Blocks/FeatureGrid",
	component: FeatureGridBlock,
	args: { block },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Features" });
		await expect(within(region).getAllByRole("heading", { level: 3 })).toHaveLength(3);
	},
});

/**
 * Icons are uploads: square, wide and tall ones keep their shape. By default they are filled with
 * the accent colour by their shape, on a light square tile; one switched off keeps its own colours,
 * 3rem tall; a feature may have none.
 */
export const IconShapes = meta.story({
	args: {
		block: {
			...block,
			items: [
				{ icon: placeholderImage("square", 48, 48), tint: true, title: "[en] Square", text: null },
				{ icon: placeholderImage("wide", 96, 48), tint: true, title: "[en] Wide", text: null },
				{ icon: placeholderImage("tall", 24, 48), tint: true, title: "[en] Tall", text: null },
				{
					icon: placeholderImage("own", 48, 48),
					tint: false,
					title: "[en] Own colours",
					text: null,
				},
				{ icon: null, tint: true, title: "[en] Without an icon", text: "[en] Feature text." },
			],
		},
	},
	play: async ({ canvasElement }) => {
		const tinted = [...canvasElement.querySelectorAll<HTMLElement>("[data-tinted-icon]")];
		await expect(tinted).toHaveLength(3);
		for (const icon of tinted) {
			await expect(icon.getBoundingClientRect().height).toBe(36);
			// The site's accent fills it, on a square tile of a lighter shade.
			await expect(getComputedStyle(icon).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
			const tile = icon.parentElement?.getBoundingClientRect();
			await expect([tile?.width, tile?.height]).toEqual([64, 64]);
		}
		// Wide and tall icons keep their shape; a wide one gets no wider than the tile allows.
		await expect(tinted[1]?.getBoundingClientRect().width).toBe(48);
		await expect(tinted[2]?.getBoundingClientRect().width).toBe(18);
		// The one in its own colours is an image, decorative like the others.
		await expect(canvasElement.querySelectorAll("img")).toHaveLength(1);
		await expect(within(canvasElement).queryAllByRole("img")).toHaveLength(0);
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

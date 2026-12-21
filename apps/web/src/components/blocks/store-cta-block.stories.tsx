import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { StoreCtaBlock } from "./store-cta-block";

const block = blockFixture("store-cta");

const meta = preview.meta({
	title: "Blocks/StoreCta",
	component: StoreCtaBlock,
	args: { locale: "en", block },
});

/** Without links of its own, the block shows the design's store links. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const region = within(canvasElement).getByRole("region", { name: "[en] Get it" });
		await expect(within(region).getByRole("link", { name: "99 CZK – Our store" })).toBeVisible();
	},
});

/** Only the buttons; the panel keeps a name for screen readers. */
export const WithoutHeading = meta.story({
	args: { block: { ...block, heading: null, text: null } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByRole("heading")).toBeNull();
		await expect(canvas.getByRole("region", { name: "Get this design" })).toBeVisible();
	},
});

export const Czech = meta.story({
	args: { locale: "cs", block: blockFixture("store-cta", "cs") },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

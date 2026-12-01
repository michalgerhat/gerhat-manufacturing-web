import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { FeatureGridBlock } from "./feature-grid-block";

const block = blockFixture("feature-grid");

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

const icons = [
	"material",
	"clock",
	"layers",
	"support",
	"ruler",
	"weight",
	"printer",
	"tool",
	"check",
	"star",
] as const;

/** Every icon the CMS offers, and a feature without one. */
export const AllIcons = meta.story({
	args: {
		block: {
			...block,
			items: [
				...icons.map((icon) => ({ icon, title: icon, text: "[en] Feature text." })),
				{ icon: null, title: "[en] Without an icon", text: null },
			],
		},
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

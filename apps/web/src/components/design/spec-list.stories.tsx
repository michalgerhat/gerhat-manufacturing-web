import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { SpecList } from "./spec-list";

const meta = preview.meta({
	title: "Design/SpecList",
	component: SpecList,
	parameters: { layout: "padded" },
	args: {
		specs: [
			{ label: "[en] Material", value: "PLA" },
			{ label: "[en] Print time", value: "4 h" },
			{
				label: "[en] A long label that wraps",
				value: "[en] A long value that wraps onto several lines on narrow screens",
			},
			{
				label: "[en] Extra print parameters",
				value: "[en] Layer height 0.2 mm\n[en] 4 walls\n[en] 20 % infill",
			},
		],
	},
	decorators: [
		(Story) => (
			<div style={{ maxWidth: "28rem" }}>
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		// A multi-line value keeps its line breaks on screen.
		const values = within(canvasElement).getAllByRole("definition");
		// biome-ignore lint/performance/useDomNodeTextContent: textContent would pass even if the breaks collapsed
		await expect(values.at(-1)?.innerText).toBe(
			"[en] Layer height 0.2 mm\n[en] 4 walls\n[en] 20 % infill",
		);
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

/** Only as wide as the content needs, with room around it (the Specs block). */
export const Fit = meta.story({ args: { fit: true } });

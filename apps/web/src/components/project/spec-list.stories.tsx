import preview from "../../../.storybook/preview";
import { SpecList } from "./spec-list";

const meta = preview.meta({
	title: "Project/SpecList",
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

export const Default = meta.story({});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

/** Only as wide as the content needs, with room around it (the Specs block). */
export const Fit = meta.story({ args: { fit: true } });

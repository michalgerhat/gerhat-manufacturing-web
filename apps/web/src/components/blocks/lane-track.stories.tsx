import { expect, within } from "storybook/test";
import { designLaneFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { LaneTrack, laneVars } from "./lane-track";

const { designs } = designLaneFixture("en");

const meta = preview.meta({
	title: "Blocks/LaneTrack",
	component: LaneTrack,
	parameters: { layout: "padded" },
	args: { locale: "en", designs },
	// The lane's card sizes come from its block.
	decorators: [
		(Story) => (
			<div className={laneVars}>
				<Story />
			</div>
		),
	],
});

/** A plain lane: both edges fade into white when there is more to scroll to. */
export const Plain = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole("article")).toHaveLength(designs.length);
	},
});

/** Beside a panel at the start: cards moving towards it fade out, leaving no visible piece. */
export const PanelStart = meta.story({
	args: { panel: "start" },
	decorators: [
		(Story) => (
			<div className="md:[--lane-fade:5rem]">
				<Story />
			</div>
		),
	],
});

/** Beside a panel at the end: cards still to come fade in from it. */
export const PanelEnd = meta.story({
	args: { panel: "end" },
	decorators: [
		(Story) => (
			<div className="md:[--lane-fade:5rem]">
				<Story />
			</div>
		),
	],
});

import { expect, within } from "storybook/test";
import { projectLaneFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { ProjectLaneBlock } from "./project-lane-block";

const block = projectLaneFixture("en");

const meta = preview.meta({
	title: "Blocks/ProjectLane",
	component: ProjectLaneBlock,
	parameters: { layout: "padded" },
	args: { locale: "en", block },
});

/** One line that scrolls sideways. */
export const Desktop = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent(block.heading);
		await expect(canvas.getAllByRole("article")).toHaveLength(block.projects.length);
	},
});

/** A column of the first four designs. */
export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Short = meta.story({
	args: { block: { ...block, projects: block.projects.slice(0, 2) } },
});

export const Czech = meta.story({ args: { locale: "cs", block: projectLaneFixture("cs") } });

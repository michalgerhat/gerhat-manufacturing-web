import { expect, within } from "storybook/test";
import { projectPageFixture } from "#/mocks/project";
import preview from "../../../.storybook/preview";
import { HaloProject } from "./halo-project";

const project = projectPageFixture("en", "halo-project");

const meta = preview.meta({
	title: "Project/HaloProject",
	component: HaloProject,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", project },
});

/** A leading Hero block carries the page's h1. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole("heading", { level: 1 })).toHaveLength(1);
		await expect(
			canvas.getByRole("heading", { level: 1, name: "[en] Hero heading" }),
		).toBeVisible();
	},
});

/** Without a leading Hero, the design's title and excerpt open the page. */
export const WithoutHero = meta.story({
	args: { project: { ...project, blocks: project.blocks.slice(1) } },
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("heading", { level: 1, name: project.title }),
		).toBeVisible();
	},
});

export const Czech = meta.story({
	args: { locale: "cs", project: projectPageFixture("cs", "halo-project") },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

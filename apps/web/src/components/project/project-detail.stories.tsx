import { expect, within } from "storybook/test";
import { projectPageFixture } from "#/mocks/project";
import preview from "../../../.storybook/preview";
import { ProjectDetail } from "./project-detail";

const project = projectPageFixture("en");

const meta = preview.meta({
	title: "Project/ProjectDetail",
	component: ProjectDetail,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", project },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 1, name: project.title })).toBeVisible();
		await expect(canvas.getByRole("heading", { level: 2, name: "Related designs" })).toBeVisible();
	},
});

export const Czech = meta.story({ args: { locale: "cs", project: projectPageFixture("cs") } });

export const Minimal = meta.story({
	args: {
		project: {
			...project,
			excerpt: null,
			description: null,
			gallery: project.gallery.slice(0, 1),
			storeLinks: [],
			specs: [],
			tags: [],
			related: [],
		},
	},
});

/** A halo design: the same top, then the owner's blocks instead of the description. */
export const Halo = meta.story({
	args: { project: projectPageFixture("en", "halo-project") },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole("heading", { level: 1 })).toHaveLength(1);
		await expect(canvas.getByRole("region", { name: "[en] Features" })).toBeVisible();
		await expect(canvas.queryByRole("heading", { name: "Description" })).toBeNull();
	},
});

export const HaloMobile = meta.story({
	args: { project: projectPageFixture("en", "halo-project") },
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

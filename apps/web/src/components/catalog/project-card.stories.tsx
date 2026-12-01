import { expect, within } from "storybook/test";
import { projectCardsFixture } from "#/mocks/catalog";
import preview from "../../../.storybook/preview";
import { ProjectCard } from "./project-card";

const [project] = projectCardsFixture("en", 1);
if (!project) throw new Error("fixture has no projects");

const meta = preview.meta({
	title: "Catalog/ProjectCard",
	component: ProjectCard,
	args: { locale: "en", project },
	decorators: [
		(Story) => (
			<div style={{ maxWidth: "18rem" }}>
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: project.title });
		await expect(link).toHaveAttribute("href", "/en/design/standard-project-1");
	},
});

export const Czech = meta.story({
	args: { locale: "cs", project: projectCardsFixture("cs", 1)[0] },
});

export const LongTitle = meta.story({
	args: {
		project: {
			...project,
			title: "[en] A much longer placeholder title that wraps onto several lines in a card",
			excerpt:
				"[en] A long placeholder excerpt. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.",
		},
	},
});

export const WithoutImageOrExcerpt = meta.story({
	args: { project: { ...project, image: null, excerpt: null } },
});

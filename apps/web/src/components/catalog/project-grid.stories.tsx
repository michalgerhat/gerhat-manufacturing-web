import { projectCardsFixture } from "#/mocks/catalog";
import preview from "../../../.storybook/preview";
import { ProjectGrid } from "./project-grid";

const meta = preview.meta({
	title: "Catalog/ProjectGrid",
	component: ProjectGrid,
	parameters: { layout: "padded" },
	args: { locale: "en", projects: projectCardsFixture("en", 12) },
});

export const Desktop = meta.story({});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Czech = meta.story({ args: { locale: "cs", projects: projectCardsFixture("cs", 5) } });

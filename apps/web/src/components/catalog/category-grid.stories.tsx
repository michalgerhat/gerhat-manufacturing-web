import { categoryCardsFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { CategoryGrid } from "./category-grid";

const meta = preview.meta({
	title: "Catalog/CategoryGrid",
	component: CategoryGrid,
	parameters: { layout: "padded" },
	args: { locale: "en", categories: categoryCardsFixture("en") },
});

export const Desktop = meta.story({});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Czech = meta.story({ args: { locale: "cs", categories: categoryCardsFixture("cs") } });

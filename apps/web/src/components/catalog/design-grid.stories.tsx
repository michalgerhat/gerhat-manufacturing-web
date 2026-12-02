import { designCardsFixture } from "#/mocks/catalog";
import preview from "../../../.storybook/preview";
import { DesignGrid } from "./design-grid";

const meta = preview.meta({
	title: "Catalog/DesignGrid",
	component: DesignGrid,
	parameters: { layout: "padded" },
	args: { locale: "en", designs: designCardsFixture("en", 12) },
});

export const Desktop = meta.story({});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const Czech = meta.story({ args: { locale: "cs", designs: designCardsFixture("cs", 5) } });

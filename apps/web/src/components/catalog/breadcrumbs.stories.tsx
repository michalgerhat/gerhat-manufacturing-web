import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Breadcrumbs } from "./breadcrumbs";

const meta = preview.meta({
	title: "Catalog/Breadcrumbs",
	component: Breadcrumbs,
	parameters: { layout: "padded" },
	args: {
		locale: "en",
		items: [
			{ name: "Home", href: "/en" },
			{ name: "[en] Category A", href: "/en/category/category-a" },
			{ name: "[en] Category A2", href: "/en/category/category-a2" },
		],
	},
});

/** The ancestors of a page (here a sub-sub-category); the page itself is its title. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const nav = within(canvasElement).getByRole("navigation", { name: "Breadcrumbs" });
		await expect(within(nav).getAllByRole("link")).toHaveLength(3);
	},
});

/** A top-level category's trail would be only the home page, which the header links to: none. */
export const TopLevel = meta.story({
	args: {
		items: [{ name: "Úvod", href: "/cs" }],
		locale: "cs",
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole("navigation")).toBeNull();
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

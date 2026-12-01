import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { SortControl } from "./sort-control";

const meta = preview.meta({
	title: "Catalog/SortControl",
	component: SortControl,
	parameters: { layout: "padded" },
	args: { locale: "en", action: "/en/category/category-a", sort: undefined },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const select = within(canvasElement).getByRole("combobox", { name: "Sort by" });
		await expect(select).toHaveValue("");
	},
});

export const NameDescending = meta.story({
	args: { sort: "name-desc" },
	play: async ({ canvasElement }) => {
		const select = within(canvasElement).getByRole("combobox", { name: "Sort by" });
		await expect(select).toHaveValue("name-desc");
	},
});

export const Czech = meta.story({ args: { locale: "cs", action: "/cs/category/category-a" } });

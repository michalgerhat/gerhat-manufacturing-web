import { expect, userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { SortControl } from "./sort-control";

const meta = preview.meta({
	title: "Catalog/SortControl",
	component: SortControl,
	parameters: { layout: "padded" },
	args: { locale: "en", action: "/en/category/category-a", sort: undefined },
	// Room for the dropdown below the button.
	decorators: [(Story) => <div className="flex min-h-64 justify-end">{Story()}</div>],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("button", { name: "Sort by Recommended" }),
		).toBeVisible();
	},
});

export const Open = meta.story({
	args: { sort: "name-desc" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const button = canvas.getByRole("button", { name: "Sort by Name (Z–A)" });
		await userEvent.click(button);
		const list = canvas.getByRole("list", { name: "Sort by" });
		await expect(list).toBeVisible();
		await expect(within(list).getByRole("link", { name: "Name (Z–A)" })).toHaveAttribute(
			"aria-current",
			"true",
		);
		await expect(within(list).getByRole("link", { name: "Recommended" })).toHaveAttribute(
			"href",
			"/en/category/category-a",
		);
		await expect(within(list).getByRole("link", { name: "Name (A–Z)" })).toHaveAttribute(
			"href",
			"/en/category/category-a?sort=name-asc",
		);
	},
});

export const Czech = meta.story({ args: { locale: "cs", action: "/cs/category/category-a" } });

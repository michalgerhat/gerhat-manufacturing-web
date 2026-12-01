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
			{ name: "[en] Category A2a", href: "/en/category/category-a2a" },
		],
	},
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const nav = within(canvasElement).getByRole("navigation", { name: "Breadcrumbs" });
		const current = within(nav).getByRole("link", { name: "[en] Category A2a" });
		await expect(current).toHaveAttribute("aria-current", "page");
	},
});

export const TopLevel = meta.story({
	args: {
		items: [
			{ name: "Úvod", href: "/cs" },
			{ name: "[cs] Category A", href: "/cs/category/category-a" },
		],
		locale: "cs",
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

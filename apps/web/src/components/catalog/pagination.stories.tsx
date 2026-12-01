import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Pagination } from "./pagination";

const meta = preview.meta({
	title: "Catalog/Pagination",
	component: Pagination,
	parameters: { layout: "padded" },
	args: {
		locale: "en",
		page: 5,
		pageCount: 10,
		href: (page: number) => `/en/category/category-d${page > 1 ? `?page=${page}` : ""}`,
	},
});

export const Middle = meta.story({
	play: async ({ canvasElement }) => {
		const nav = within(canvasElement).getByRole("navigation", { name: "Pages" });
		await expect(within(nav).getByRole("link", { name: "Page 5" })).toHaveAttribute(
			"aria-current",
			"page",
		);
		await expect(within(nav).getByRole("link", { name: "Previous" })).toHaveAttribute(
			"href",
			"/en/category/category-d?page=4",
		);
		await expect(within(nav).getByRole("link", { name: "Page 1" })).toHaveAttribute(
			"href",
			"/en/category/category-d",
		);
	},
});

export const FirstPage = meta.story({ args: { page: 1 } });

export const LastPage = meta.story({ args: { page: 10 } });

export const Czech = meta.story({ args: { locale: "cs", page: 2, pageCount: 3 } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

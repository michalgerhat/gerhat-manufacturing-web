import { expect, userEvent, within } from "storybook/test";
import { layoutFixture } from "#/mocks/layout";
import preview from "../../../.storybook/preview";
import { DesktopNav } from "./desktop-nav";

const { locale, menu, currentPath } = layoutFixture("en");

const meta = preview.meta({
	title: "Layout/DesktopNav",
	component: DesktopNav,
	parameters: { layout: "padded" },
	args: { locale, menu, currentPath },
});

export const Closed = meta.story({});

export const Czech = meta.story({ args: { locale: "cs", menu: layoutFixture("cs").menu } });

export const ActiveChild = meta.story({ args: { currentPath: "/en/category/category-a2" } });

export const Open = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const category = canvas.getByRole("link", { name: "[en] Category A" });
		await userEvent.hover(category);
		await expect(category).toHaveAttribute("aria-expanded", "true");
		await expect(canvas.getByRole("link", { name: "[en] Category A1" })).toBeVisible();
	},
});

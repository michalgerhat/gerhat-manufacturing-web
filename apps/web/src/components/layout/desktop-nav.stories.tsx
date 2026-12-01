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
	parameters: {
		// Radix renders an aria-hidden focus proxy next to an open trigger that only forwards Tab
		// into the dropdown; axe flags it as focusable hidden content. Only this rule, only here.
		a11y: { config: { rules: [{ id: "aria-hidden-focus", enabled: false }] } },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const trigger = canvas.getByRole("button", { name: "[en] Category A" });
		await userEvent.click(trigger);
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		await expect(canvas.getByRole("link", { name: "[en] Category A1" })).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
	},
});

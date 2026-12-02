import { expect, userEvent, within } from "storybook/test";
import { layoutFixture } from "#/mocks/layout";
import preview from "../../../.storybook/preview";
import { MobileNav } from "./mobile-nav";

const { locale, menu, currentPath, languageHrefs } = layoutFixture("en");

const meta = preview.meta({
	title: "Layout/MobileNav",
	component: MobileNav,
	parameters: { layout: "padded" },
	globals: { viewport: { value: "mobile1", isRotated: false } },
	args: { locale, menu, currentPath, languageHrefs, hasAbout: true },
});

export const Closed = meta.story({});

export const Open = meta.story({
	args: { currentPath: "/en/category/category-a1" },
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: "Menu" }));
		const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Menu" });
		const current = within(dialog).getByRole("link", { name: "[en] Category A1" });
		await expect(current).toHaveAttribute("aria-current", "page");
		await expect(within(dialog).getByRole("link", { name: "About me" })).toBeVisible();
		await expect(within(dialog).getByRole("button", { name: "Language: English" })).toBeVisible();
	},
});

export const OpenCzech = meta.story({
	args: { ...layoutFixture("cs") },
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: "Menu" }));
		const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Menu" });
		await expect(within(dialog).getByRole("button", { name: "Zavřít menu" })).toBeVisible();
	},
});

import { expect, userEvent, within } from "storybook/test";
import { layoutFixture } from "#/mocks/layout";
import preview from "../../../.storybook/preview";
import { SiteHeader } from "./site-header";

const {
	tagline: _t,
	contactEmail: _c,
	contactAddress: _a,
	socials: _s,
	...en
} = layoutFixture("en");
const {
	tagline: _tc,
	contactEmail: _cc,
	contactAddress: _ac,
	socials: _sc,
	...cs
} = layoutFixture("cs");

const meta = preview.meta({
	title: "Layout/SiteHeader",
	component: SiteHeader,
	parameters: { layout: "fullscreen" },
	args: { ...en, hasAbout: true },
});

export const English = meta.story({});

export const Czech = meta.story({ args: cs });

export const CurrentCategory = meta.story({
	args: { currentPath: "/en/category/category-a1" },
});

export const DropdownOpen = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const category = canvas.getByRole("link", { name: "[en] Category A" });
		await userEvent.hover(category);
		await expect(category).toHaveAttribute("aria-expanded", "true");
		await expect(canvas.getByRole("link", { name: "[en] Category A2" })).toBeVisible();
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const MobileDrawerOpen = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const button = canvas.queryByRole("button", { name: "Menu" });
		// The drawer trigger only shows below the lg breakpoint (the test runner's viewport may be wider).
		if (!button?.checkVisibility()) return;
		await userEvent.click(button);
		const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Menu" });
		await expect(within(dialog).getByRole("link", { name: "[en] Category A2" })).toBeVisible();
		await expect(within(dialog).getByRole("button", { name: "Language: English" })).toBeVisible();
	},
});

export const AboutCurrent = meta.story({
	args: { currentPath: "/en/about" },
	play: async ({ canvasElement }) => {
		const about = within(canvasElement).getByRole("link", { name: "About me" });
		// The header link shows from the lg breakpoint; below it the drawer has it.
		if (!about.checkVisibility()) return;
		await expect(about).toHaveAttribute("aria-current", "page");
	},
});

export const NoMenu = meta.story({ args: { menu: [], hasAbout: false } });

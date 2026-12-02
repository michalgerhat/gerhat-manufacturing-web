import { expect, userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { LanguageSwitch } from "./language-switch";

const meta = preview.meta({
	title: "Layout/LanguageSwitch",
	component: LanguageSwitch,
	parameters: { layout: "centered" },
	args: { locale: "en", hrefs: { en: "/en/page", cs: "/cs/page" } },
});

export const FromEnglish = meta.story({});

export const FromCzech = meta.story({ args: { locale: "cs" } });

/** The button shows the page's language; the list underlines it (`aria-current`) and links the other one. */
export const Open = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const button = canvas.getByRole("button", { name: "Language: English" });
		await userEvent.click(button);
		await expect(button).toHaveAttribute("aria-expanded", "true");
		await expect(canvas.getByRole("link", { name: "English" })).toHaveAttribute(
			"aria-current",
			"true",
		);
		const czech = canvas.getByRole("link", { name: "Čeština" });
		await expect(czech).toBeVisible();
		await expect(czech).toHaveAttribute("href", "/cs/page");
		await expect(czech).toHaveAttribute("hreflang", "cs");
	},
});

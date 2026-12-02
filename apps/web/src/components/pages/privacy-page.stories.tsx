import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { PrivacyPage } from "./privacy-page";

const meta = preview.meta({
	title: "Pages/Privacy",
	component: PrivacyPage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", contactEmail: "hello@example.com" },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("link", { name: "hello@example.com" }),
		).toHaveAttribute("href", "mailto:hello@example.com");
	},
});

export const Czech = meta.story({ args: { locale: "cs" } });

export const WithoutContact = meta.story({ args: { contactEmail: null } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

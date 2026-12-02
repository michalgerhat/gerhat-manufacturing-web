import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Brand } from "./brand";

const meta = preview.meta({
	title: "Foundations/Brand",
	component: Brand,
	parameters: { layout: "padded" },
	args: { siteName: "Gerhat Manufacturing", variant: "mark" },
});

/** The logo with the site name as text. */
export const Mark = meta.story({
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("Gerhat Manufacturing")).toBeVisible();
	},
});

export const MarkLarge = meta.story({ args: { size: "lg" } });

/** The logo with its own lettering; the name is the image's alt text. */
export const Logotype = meta.story({
	args: { variant: "logotype" },
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("img", { name: "Gerhat Manufacturing" }),
		).toBeVisible();
	},
});

export const LogotypeLarge = meta.story({ args: { variant: "logotype", size: "lg" } });

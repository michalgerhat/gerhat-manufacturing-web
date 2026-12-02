import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Logotype } from "./logotype";

const meta = preview.meta({
	title: "Foundations/Logotype",
	component: Logotype,
	parameters: { layout: "padded" },
	args: { siteName: "Gerhat Manufacturing" },
});

/** The logo with its own lettering; the site name is the image's alt text. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("img", { name: "Gerhat Manufacturing" }),
		).toBeVisible();
	},
});

export const Phone = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

import { expect, within } from "storybook/test";
import { aboutPageFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { AboutPage } from "./about-page";

const meta = preview.meta({
	title: "Pages/About",
	component: AboutPage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", about: aboutPageFixture("en") },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent("[en] About");
		await expect(canvas.getAllByRole("heading", { level: 1 })).toHaveLength(1);
	},
});

export const Czech = meta.story({ args: { locale: "cs", about: aboutPageFixture("cs") } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

import { expect, within } from "storybook/test";
import { aboutPageFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { AboutPage } from "./about-page";

const about = aboutPageFixture("en");

const meta = preview.meta({
	title: "Pages/About",
	component: AboutPage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", about },
});

/** Starts with a Hero: its heading is the page's only `h1`; the CMS title isn't shown. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const headings = canvas.getAllByRole("heading", { level: 1 });
		await expect(headings).toHaveLength(1);
		await expect(headings[0]).toHaveTextContent("[en] Hero heading");
		await expect(canvas.queryByText("[en] About")).toBeNull();
	},
});

/** Starts with another block: the CMS title is a visually hidden `h1`. */
export const WithoutHero = meta.story({
	args: { about: { ...about, blocks: about.blocks.slice(1) } },
	play: async ({ canvasElement }) => {
		const heading = within(canvasElement).getByRole("heading", { level: 1, name: "[en] About" });
		await expect(heading).toHaveClass("sr-only");
	},
});

export const Czech = meta.story({ args: { locale: "cs", about: aboutPageFixture("cs") } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

import { expect, within } from "storybook/test";
import { homePageFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { HomePage } from "./home-page";

const home = homePageFixture("en");

const meta = preview.meta({
	title: "Pages/Home",
	component: HomePage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", siteName: "Gerhat Manufacturing", tagline: "[en] Tagline", home },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
			"[en] Home hero heading",
		);
		await expect(canvas.getByRole("heading", { name: "[en] Featured designs" })).toBeVisible();
		await expect(canvas.getByRole("heading", { name: "Browse by category" })).toBeVisible();
	},
});

export const Czech = meta.story({ args: { locale: "cs", home: homePageFixture("cs") } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

/** No Home published yet: the site name and tagline open the page. */
export const Empty = meta.story({
	args: {
		home: {
			hero: null,
			featuredProjects: [],
			featuredCategories: [],
			blocks: [],
			seo: { metaTitle: null, metaDescription: null },
		},
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByRole("heading", { level: 1 })).toHaveTextContent(
			"Gerhat Manufacturing",
		);
	},
});

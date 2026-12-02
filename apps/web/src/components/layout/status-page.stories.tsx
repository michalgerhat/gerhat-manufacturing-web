import { expect, within } from "storybook/test";
import { layoutFixture } from "#/mocks/layout";
import preview from "../../../.storybook/preview";
import { StatusPage } from "./status-page";

const meta = preview.meta({
	title: "Layout/StatusPage",
	component: StatusPage,
	parameters: { layout: "fullscreen" },
	args: { locale: "en", kind: "not-found" },
});

export const NotFound = meta.story({});

export const NotFoundCzech = meta.story({ args: { locale: "cs" } });

export const NotFoundWithCategories = meta.story({
	args: { categories: layoutFixture("en").menu },
	play: async ({ canvasElement }) => {
		const nav = within(canvasElement).getByRole("navigation", { name: "Browse the categories" });
		await expect(within(nav).getByRole("link", { name: "[en] Category A" })).toHaveAttribute(
			"href",
			"/en/category/category-a",
		);
	},
});

export const NotFoundMobile = meta.story({
	args: { categories: layoutFixture("en").menu },
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const ErrorPage = meta.story({ args: { kind: "error" } });

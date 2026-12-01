import { expect, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { StoreLinks } from "./store-links";

const meta = preview.meta({
	title: "Project/StoreLinks",
	component: StoreLinks,
	parameters: { layout: "padded" },
	args: {
		locale: "en",
		links: [
			{ platform: "own-store", url: "https://example.com/store/item", label: null },
			{ platform: "printables", url: "https://example.com/printables/item", label: null },
			{ platform: "other", url: "https://example.com/other", label: "[en] Custom label" },
		],
	},
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: "Printables" });
		await expect(link).toHaveAttribute("href", "https://example.com/printables/item");
	},
});

export const Czech = meta.story({ args: { locale: "cs" } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

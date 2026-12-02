import { expect, fn, userEvent, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { StoreLinks } from "./store-links";

const meta = preview.meta({
	title: "Design/StoreLinks",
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

/** A click is counted in Umami as `store_click`, with the design, the platform and the locale. */
export const TracksClicks = meta.story({
	args: { design: "wall-hook" },
	play: async ({ canvasElement }) => {
		const track = fn(() => Promise.resolve());
		window.umami = { track };
		// Stay on the story instead of following the link.
		const stay = (event: Event) => event.preventDefault();
		canvasElement.addEventListener("click", stay);
		try {
			await userEvent.click(within(canvasElement).getByRole("link", { name: "Printables" }));
			await expect(track).toHaveBeenCalledOnce();
			await expect(track).toHaveBeenCalledWith("store_click", {
				design: "wall-hook",
				platform: "printables",
				locale: "en",
			});
		} finally {
			canvasElement.removeEventListener("click", stay);
			delete window.umami;
		}
	},
});

/** Every platform in its own colour; axe checks each button's text contrast. */
export const AllPlatforms = meta.story({
	args: {
		links: (
			[
				"own-store",
				"printables",
				"makerworld",
				"thangs",
				"cults3d",
				"thingiverse",
				"etsy",
				"other",
			] as const
		).map((platform) => ({ platform, url: `https://example.com/${platform}`, label: null })),
	},
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: "Thingiverse" });
		await expect(link).toHaveAttribute("href", "https://example.com/thingiverse");
	},
});

export const Czech = meta.story({ args: { locale: "cs" } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

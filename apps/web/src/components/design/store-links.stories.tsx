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
			{
				platform: "own-store",
				url: "https://example.com/store/item",
				price: { amount: 99, currency: "CZK" },
			},
			{ platform: "printables", url: "https://example.com/printables/item", price: null },
			{
				platform: "other",
				url: "https://example.com/other",
				price: { amount: 4.99, currency: "EUR" },
			},
		],
	},
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const link = canvas.getByRole("link", { name: "Free – Printables" });
		await expect(link).toHaveAttribute("href", "https://example.com/printables/item");
		await expect(canvas.getByRole("link", { name: "99 CZK – Our store" })).toBeVisible();
		await expect(canvas.getByRole("link", { name: "4.99 EUR – Store" })).toBeVisible();
	},
});

/** Not out yet: a disabled "Coming soon" button, without a store. */
export const ComingSoon = meta.story({
	args: {
		links: [
			{ platform: "coming-soon", url: null, price: null },
			{ platform: "makerworld", url: "https://example.com/makerworld", price: null },
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Coming soon" })).toBeDisabled();
		await expect(canvas.getAllByRole("link")).toHaveLength(1);
	},
});

/** A click is counted in Umami as `store_click`, with the design, the platform and the locale. */
/** Czech writes prices its own way. */
export const Czech = meta.story({
	args: { locale: "cs" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// Czech separates a price with a no-break space.
		await expect(canvas.getByRole("link", { name: /^99\s+Kč – Náš e-shop$/ })).toBeVisible();
		await expect(canvas.getByRole("link", { name: "Zdarma – Printables" })).toBeVisible();
		await expect(canvas.getByRole("link", { name: /^4,99\s+€ – Obchod$/ })).toBeVisible();
	},
});

export const TracksClicks = meta.story({
	args: { design: "wall-hook" },
	play: async ({ canvasElement }) => {
		const track = fn(() => Promise.resolve());
		window.umami = { track };
		// Stay on the story instead of following the link.
		const stay = (event: Event) => event.preventDefault();
		canvasElement.addEventListener("click", stay);
		try {
			await userEvent.click(within(canvasElement).getByRole("link", { name: "Free – Printables" }));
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
		).map((platform) => ({ platform, url: `https://example.com/${platform}`, price: null })),
	},
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: "Free – Thingiverse" });
		await expect(link).toHaveAttribute("href", "https://example.com/thingiverse");
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

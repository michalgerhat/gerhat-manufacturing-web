import { expect, userEvent, waitFor, within } from "storybook/test";
import { galleryItems } from "#/lib/media";
import { blockFixture } from "#/mocks/blocks";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { StepsBlock } from "./steps-block";

const block = blockFixture("steps");

const meta = preview.meta({
	title: "Blocks/Steps",
	component: StepsBlock,
	args: { title: "Page title", locale: "en", block },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
		await expect(
			canvas.getByRole("heading", { level: 3, name: "Step 2: [en] Step 2" }),
		).toBeVisible();
	},
});

export const WithoutMedia = meta.story({
	args: { block: { ...block, items: block.items.map((step) => ({ ...step, media: [] })) } },
});

/** The first step has several photos: a small carousel with thumbnails of its own. */
export const WithCarousel = meta.story({
	args: {
		block: {
			...block,
			items: block.items.map((step, index) =>
				index === 0
					? {
							...step,
							media: galleryItems(
								[
									placeholderMedia("step-1-a", 1000, 1000),
									placeholderMedia("step-1-b", 1600, 900),
									placeholderMedia("step-1-c", 900, 1200),
								],
								(url) => url,
							),
						}
					: step,
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const carousel = canvas.getByRole("region", { name: "Gallery: [en] Step 1" });
		const thumbnails = within(carousel).getAllByRole("button", { name: /^Show image/ });
		await expect(thumbnails).toHaveLength(3);
		await userEvent.click(thumbnails[1] as HTMLElement);
		// The stage scrolls to it, then the thumbnail shows it is the current one.
		await waitFor(() => expect(thumbnails[1]).toHaveAttribute("aria-current", "true"));
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

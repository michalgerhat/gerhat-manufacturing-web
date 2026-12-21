import { expect, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { HeroBlock } from "./hero-block";

const block = blockFixture("hero");

const meta = preview.meta({
	title: "Blocks/Hero",
	component: HeroBlock,
	args: { locale: "en", block, headingLevel: 1, priority: true },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			canvas.getByRole("heading", { level: 1, name: block.heading ?? "" }),
		).toBeVisible();
		await expect(canvas.getByRole("link", { name: "[en] Hero action" })).toHaveAttribute(
			"href",
			"https://example.com/store/item",
		);
	},
});

export const TextOnly = meta.story({
	args: { block: { ...block, media: null, cta: { label: "Browse designs", url: "/en" } } },
});

export const WithoutAction = meta.story({ args: { block: { ...block, cta: null, text: null } } });

/** Every part is optional, the heading too. */
export const WithoutHeading = meta.story({
	args: { block: { ...block, heading: null } },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole("heading")).toBeNull();
	},
});

/** The heading, text and button centred. */
export const Centered = meta.story({
	args: { block: { ...block, align: "center", media: null } },
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("link").getBoundingClientRect();
		const box = canvasElement.getBoundingClientRect();
		await expect(button.left + button.width / 2).toBeCloseTo(box.left + box.width / 2, 0);
	},
});

export const MediaLeft = meta.story({ args: { block: { ...block, mediaPosition: "left" } } });

export const MediaAbove = meta.story({
	args: { block: { ...block, mediaPosition: "above" } },
	play: async ({ canvasElement }) => {
		// The media comes first in the layout, before the heading.
		const media = canvasElement.querySelector("img");
		const heading = within(canvasElement).getByRole("heading", { level: 1 });
		await expect(media?.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		// Full width already, so there is nothing to open.
		await expect(canvasElement.querySelector("button")).toBeNull();
	},
});

export const MediaBelow = meta.story({ args: { block: { ...block, mediaPosition: "below" } } });

export const Czech = meta.story({ args: { locale: "cs", block: blockFixture("hero", "cs") } });

/** On phones the button is centred whatever the alignment. */
export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

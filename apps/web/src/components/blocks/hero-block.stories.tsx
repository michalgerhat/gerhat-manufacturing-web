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
		await expect(canvas.getByRole("heading", { level: 1, name: block.heading })).toBeVisible();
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

export const MediaLeft = meta.story({ args: { block: { ...block, mediaPosition: "left" } } });

export const MediaAbove = meta.story({
	args: { block: { ...block, mediaPosition: "above" } },
	play: async ({ canvasElement }) => {
		// The media comes first in the layout, before the heading.
		const media = canvasElement.querySelector("img");
		const heading = within(canvasElement).getByRole("heading", { level: 1 });
		await expect(media?.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	},
});

export const MediaBelow = meta.story({ args: { block: { ...block, mediaPosition: "below" } } });

export const Czech = meta.story({ args: { locale: "cs", block: blockFixture("hero", "cs") } });

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

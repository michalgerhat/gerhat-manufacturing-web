import { expect, within } from "storybook/test";
import { richDesignLaneFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { RichDesignLaneBlock } from "./rich-design-lane-block";

const block = richDesignLaneFixture("en");

const meta = preview.meta({
	title: "Blocks/RichDesignLane",
	component: RichDesignLaneBlock,
	parameters: { layout: "padded" },
	args: { locale: "en", block },
});

/** The panel at the start, the cards scrolling beside it and fading out as they reach it. */
export const Desktop = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("region", { name: block.heading ?? "" })).toBeInTheDocument();
		await expect(canvas.getByText("[en] Rich lane text.")).toBeInTheDocument();
		await expect(canvas.getAllByRole("article")).toHaveLength(block.designs.length);
	},
});

/** A banner above a column of the first four designs. */
export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

/** Without a heading, the cards' titles take its level, so the outline skips none. */
export const WithoutHeading = meta.story({
	args: { block: { ...block, heading: null, text: null } },
	play: async ({ canvasElement }) => {
		const headings = within(canvasElement).getAllByRole("heading", { level: 2 });
		await expect(headings).toHaveLength(block.designs.length);
	},
});

/** Too few designs to fill the lane: they sit centred under the text, with nothing to scroll. */
export const FewDesigns = meta.story({
	args: { block: { ...block, designs: block.designs.slice(0, 2) } },
});

/** The media on the right, the cards running in from the left. */
export const MediaRight = meta.story({ args: { block: { ...block, mediaPosition: "right" } } });

/** A background video: autoplaying, muted, looping, without controls. */
export const Video = meta.story({
	args: {
		block: {
			...block,
			media: {
				type: "video",
				id: "video",
				src: "/placeholder.mp4",
				mime: "video/mp4",
				width: 1920,
				height: 1080,
				label: "",
			},
		},
	},
});

/** Without media the heading and text stand on the page's white. */
export const WithoutMedia = meta.story({ args: { block: { ...block, media: null } } });

export const Czech = meta.story({ args: { locale: "cs", block: richDesignLaneFixture("cs") } });

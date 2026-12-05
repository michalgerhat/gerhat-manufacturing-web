import { expect, userEvent, waitFor, within } from "storybook/test";
import type { GalleryItem } from "#/lib/media";
import { designPageFixture } from "#/mocks/design";
import { placeholderMedia } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { DesignGallery } from "./design-gallery";

const { gallery, title } = designPageFixture("en");
const czech = designPageFixture("cs");

const meta = preview.meta({
	title: "Design/DesignGallery",
	component: DesignGallery,
	parameters: { layout: "padded" },
	args: { locale: "en", title, items: gallery },
	decorators: [
		(Story) => (
			<div style={{ maxWidth: "44rem" }}>
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const thumbnails = canvas.getByRole("navigation", { name: "Choose an item" });
		const thumbnail = (index: number) =>
			within(thumbnails).getByRole("button", { name: `Show image ${index}` });
		await expect(thumbnail(1)).toHaveAttribute("aria-current", "true");

		await userEvent.click(canvas.getByRole("button", { name: "Next item" }));
		await waitFor(() => expect(thumbnail(2)).toHaveAttribute("aria-current", "true"));
		await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Image 2 of 4"));

		await userEvent.click(thumbnail(4));
		await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Image 4 of 4"));
		// Next wraps around to the first image.
		await userEvent.click(canvas.getByRole("button", { name: "Next item" }));
		await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Image 1 of 4"));
	},
});

export const Lightbox = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Open image 1 full size" }));
		const dialog = canvas.getByRole("dialog", { name: title });
		await expect(dialog).toHaveAttribute("open");
		await expect(within(dialog).getByRole("button", { name: "Close" })).toHaveFocus();
		await expect(within(dialog).getByText("1 / 4")).toBeVisible();

		await userEvent.keyboard("{ArrowRight}");
		await waitFor(() => expect(within(dialog).getByText("2 / 4")).toBeVisible());

		// Escape is covered by e2e: these synthetic key events can't trigger a close request.
		await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
		await waitFor(() => expect(dialog).not.toHaveAttribute("open"));
		// The carousel follows the lightbox, and focus lands on the image that is shown.
		await waitFor(() =>
			expect(canvas.getByRole("button", { name: "Open image 2 full size" })).toHaveFocus(),
		);
	},
});

export const SingleImage = meta.story({
	args: { items: gallery.slice(0, 1) },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByRole("button", { name: "Next item" })).toBeNull();
		await expect(canvas.queryByRole("navigation")).toBeNull();
	},
});

const video: GalleryItem = {
	type: "video",
	id: "video",
	// No real file in Storybook: the player shows its empty state.
	src: "/placeholder-video.mp4",
	mime: "video/mp4",
	width: 1280,
	height: 720,
	label: "",
};

export const WithVideo = meta.story({
	args: { items: [...gallery.slice(0, 2), video] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Show video 3" }));
		await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Video 3 of 3"));
	},
});

function placeholderImage(name: string, width: number, height: number): GalleryItem {
	const media = placeholderMedia(name, width, height);
	return {
		type: "image",
		id: name,
		image: { src: media.url, srcSet: null, width, height, alt: `Placeholder ${name}` },
	};
}

export const MixedAspectRatios = meta.story({
	args: {
		items: [placeholderImage("wide", 2400, 800), placeholderImage("tall", 600, 1400)],
	},
});

/** Images without alternative text in the CMS get the title and their position instead. */
export const WithoutAltText = meta.story({
	args: {
		items: gallery
			.filter((item) => item.type === "image")
			.slice(0, 2)
			.map((item) =>
				item.type === "image" ? { ...item, image: { ...item.image, alt: "" } } : item,
			),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// The stage and the lightbox both show each image.
		await expect(canvas.getAllByAltText(`${title} – image 1 of 2`)).toHaveLength(2);
		await expect(canvas.getAllByAltText(`${title} – image 2 of 2`)).toHaveLength(2);
		// Thumbnails stay decorative: their buttons are already named.
		const thumbnails = canvas.getByRole("navigation", { name: "Choose an item" });
		for (const image of thumbnails.querySelectorAll("img")) {
			await expect(image).toHaveAttribute("alt", "");
		}
	},
});

export const WithoutAltTextCzech = meta.story({
	args: {
		locale: "cs",
		title: czech.title,
		items: czech.gallery
			.filter((item) => item.type === "image")
			.slice(0, 2)
			.map((item) =>
				item.type === "image" ? { ...item, image: { ...item.image, alt: "" } } : item,
			),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getAllByAltText(`${czech.title} – obrázek 2 z 2`)).toHaveLength(2);
	},
});

export const Czech = meta.story({
	args: { locale: "cs", title: czech.title, items: czech.gallery },
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

/** More thumbnails than fit: they scroll sideways like a design lane, with small buttons. */
const many = Array.from({ length: 14 }, (_, index) => ({
	...gallery[index % gallery.length],
	id: `many-${index}`,
})) as GalleryItem[];

export const ManyItems = meta.story({
	args: { items: many },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const thumbnails = canvas.getByRole("navigation", { name: "Choose an item" });
		const strip = within(thumbnails).getByRole("list");
		await waitFor(() => expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth));

		await userEvent.click(await canvas.findByRole("button", { name: "Next thumbnails" }));
		await waitFor(() => expect(strip.scrollLeft).toBeGreaterThan(0));
		// Previous from the start wraps to the end; the stage's last item scrolls its thumbnail in.
		await userEvent.click(canvas.getByRole("button", { name: "Previous item" }));
		const last = within(strip).getAllByRole("button").at(-1);
		// A long smooth scroll back over every slide.
		const slow = { timeout: 4000 };
		await waitFor(() => expect(last).toHaveAttribute("aria-current", "true"), slow);
		await waitFor(
			() =>
				expect(strip.scrollLeft).toBeGreaterThanOrEqual(strip.scrollWidth - strip.clientWidth - 1),
			slow,
		);
	},
});

export const ManyItemsMobile = meta.story({
	args: { items: many },
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

import { expect, userEvent, waitFor, within } from "storybook/test";
import { blockFixture } from "#/mocks/blocks";
import preview from "../../../.storybook/preview";
import { VideoBlock } from "./video-block";

const block = blockFixture("video");

const meta = preview.meta({
	title: "Blocks/Video",
	component: VideoBlock,
	args: { locale: "en", block },
});

/** A YouTube video behind its façade; the player loads only after a click. */
export const Embed = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const play = canvas.getByRole("link", { name: "Play video: [en] Video" });
		await expect(play).toHaveAttribute("href", "https://www.youtube.com/watch?v=aqz-KE-bpKQ");
		await expect(canvas.getByText("Playing loads the video from YouTube.")).toBeVisible();
		await expect(canvasElement.querySelector("iframe")).toBeNull();
	},
});

/** Pressing play swaps the façade for the player (a blank page here, so tests stay offline). */
export const EmbedPlaying = meta.story({
	args: {
		block: { ...block, video: { ...block.video, embedUrl: "about:blank" } as typeof block.video },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("link", { name: /Play video/ }));
		const player = canvas.getByTitle("[en] Video");
		await expect(player.tagName).toBe("IFRAME");
		await expect(player).toHaveFocus();
	},
});

export const EmbedWithoutPoster = meta.story({
	args: {
		block: {
			...block,
			heading: null,
			caption: "[en] Caption",
			video: { ...block.video, poster: null },
		},
	},
});

export const UploadedFile = meta.story({
	args: {
		block: {
			...block,
			caption: "[en] Caption",
			video: {
				type: "file",
				src: "/placeholder.mp4",
				mime: "video/mp4",
				width: 1920,
				height: 1080,
				orientation: "horizontal",
				poster: block.video.poster,
				label: "",
			},
		},
	},
});

/** A vertical YouTube video (a Short): a narrower 9:16 player. */
export const VerticalEmbed = meta.story({
	args: {
		block: {
			...block,
			video: { ...block.video, orientation: "vertical" } as typeof block.video,
		},
	},
	play: async ({ canvasElement }) => {
		const play = within(canvasElement).getByRole("link", { name: /Play video/ });
		const { width, height } = play.getBoundingClientRect();
		await expect(Math.round((width / height) * 16)).toBe(9);
		await expect(width).toBeLessThanOrEqual(384);
	},
});

/** A vertical upload: its size (read by the CMS on upload) gives its shape from the start. */
export const VerticalUploadedFile = meta.story({
	args: {
		block: {
			...block,
			video: {
				type: "file",
				src: "/placeholder.mp4",
				mime: "video/mp4",
				width: 1080,
				height: 1920,
				orientation: "vertical",
				poster: null,
				label: "",
			},
		},
	},
	play: async ({ canvasElement }) => {
		const video = canvasElement.querySelector("video");
		const box = video?.getBoundingClientRect();
		await expect(box?.width).toBeLessThanOrEqual(384);
		await expect(Math.round(((box?.width ?? 0) / (box?.height ?? 1)) * 16)).toBe(9);
	},
});

/** An upload keeps its own shape (here 4:3) once its metadata loads, within the height cap. */
export const UploadedFileOwnShape = meta.story({
	args: {
		block: {
			...block,
			video: {
				type: "file",
				src: "/placeholder.mp4",
				mime: "video/mp4",
				width: null,
				height: null,
				orientation: "horizontal",
				poster: null,
				label: "",
			},
		},
	},
	play: async ({ canvasElement }) => {
		const video = canvasElement.querySelector("video");
		if (!video) throw new Error("no video");
		// What the browser reports for a 4:3 file.
		Object.defineProperty(video, "videoWidth", { value: 1440 });
		Object.defineProperty(video, "videoHeight", { value: 1080 });
		video.dispatchEvent(new Event("loadedmetadata"));
		await waitFor(() => {
			const box = video.getBoundingClientRect();
			expect(Math.round((box.width / box.height) * 3)).toBe(4);
		});
		// The height cap, resolved by an element as tall as it.
		const probe = document.createElement("div");
		probe.style.height = "var(--video-max-height)";
		document.body.append(probe);
		const cap = probe.getBoundingClientRect().height;
		probe.remove();
		await expect(cap).toBeGreaterThan(0);
		await expect(video.getBoundingClientRect().height).toBeLessThanOrEqual(cap + 1);
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

import { describe, expect, it } from "vitest";
import type { GalleryItem } from "#/lib/media";
import { galleryAlts } from "./lightbox";

const image = (id: string, alt = ""): GalleryItem => ({
	type: "image",
	id,
	image: { src: `/${id}.jpg`, srcSet: null, width: 800, height: 600, alt },
});

const video: GalleryItem = {
	type: "video",
	id: "video",
	src: "/video.mp4",
	mime: "video/mp4",
	width: 1280,
	height: 720,
	label: "",
};

describe("galleryAlts", () => {
	it("keeps an image's own alt text and numbers the others among the images only", () => {
		expect(
			galleryAlts([video, image("a"), image("b", "Side view"), image("c")], "Box", "en"),
		).toEqual([undefined, "Box – image 1 of 3", "Side view", "Box – image 3 of 3"]);
	});

	it("uses the title alone for a single image", () => {
		expect(galleryAlts([image("a"), video], "Box", "en")).toEqual(["Box", undefined]);
	});

	it("is localized", () => {
		expect(galleryAlts([image("a"), image("b")], "Krabička", "cs")).toEqual([
			"Krabička – obrázek 1 z 2",
			"Krabička – obrázek 2 z 2",
		]);
	});
});

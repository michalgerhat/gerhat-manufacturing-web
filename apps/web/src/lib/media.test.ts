import { describe, expect, it } from "vitest";
import { containedSizes, galleryItems, imageData, mediaItem, mediaUrl } from "./media";

const resolve = (url: string) => `https://cms.test${url}`;
const format = (url: string, width: number) => ({ url, width, height: width, mime: "", size: 0 });
const updatedAt = "2026-01-02T03:04:05.000Z";
/** `updatedAt` in base 36, as `mediaUrl` appends it. */
const v = "?v=mjwaid1k";

describe("mediaUrl", () => {
	it("appends the file's last change as a version", () => {
		expect(mediaUrl("/o.png", updatedAt, resolve)).toBe(`https://cms.test/o.png${v}`);
		expect(mediaUrl("/o.png?x=1", updatedAt, resolve)).toBe(
			"https://cms.test/o.png?x=1&v=mjwaid1k",
		);
	});

	it("changes the URL when the file changes", () => {
		expect(mediaUrl("/o.png", "2026-01-02T03:04:06.000Z", resolve)).not.toBe(
			mediaUrl("/o.png", updatedAt, resolve),
		);
	});

	it("leaves the URL as it is without a valid date, and for inline data", () => {
		expect(mediaUrl("/o.png", "", resolve)).toBe("https://cms.test/o.png");
		expect(mediaUrl("data:image/svg+xml,x", updatedAt, (url) => url)).toBe("data:image/svg+xml,x");
	});
});

describe("imageData", () => {
	it("builds a srcset from the formats and the original, smallest first", () => {
		const image = imageData(
			{
				url: "/o.png",
				width: 1200,
				height: 900,
				alternativeText: "A part",
				formats: {
					large: format("/l.png", 1000),
					thumbnail: format("/t.png", 208),
					small: format("/s.png", 500),
				},
				updatedAt,
			},
			resolve,
		);
		expect(image).toEqual({
			src: `https://cms.test/o.png${v}`,
			srcSet: `https://cms.test/t.png${v} 208w, https://cms.test/s.png${v} 500w, https://cms.test/l.png${v} 1000w, https://cms.test/o.png${v} 1200w`,
			width: 1200,
			height: 900,
			alt: "A part",
		});
	});

	it("handles images without formats or size, and missing alt text", () => {
		expect(
			imageData(
				{
					url: "/o.svg",
					width: null,
					height: null,
					alternativeText: null,
					formats: null,
					updatedAt,
				},
				resolve,
			),
		).toEqual({
			src: `https://cms.test/o.svg${v}`,
			srcSet: null,
			width: null,
			height: null,
			alt: "",
		});
	});

	it("leaves out the srcset when the original's width is unknown", () => {
		const image = imageData(
			{
				url: "/o.png",
				width: null,
				height: null,
				alternativeText: null,
				formats: { small: format("/s.png", 500) },
				updatedAt,
			},
			resolve,
		);
		expect(image.srcSet).toBeNull();
		expect(image.src).toBe(`https://cms.test/o.png${v}`);
	});

	it("drops a format as wide as the original", () => {
		const image = imageData(
			{
				url: "/o.png",
				width: 500,
				height: 500,
				alternativeText: null,
				formats: { small: format("/s.png", 500) },
				updatedAt,
			},
			resolve,
		);
		expect(image.srcSet).toBe(`https://cms.test/s.png${v} 500w`);
	});
});

describe("galleryItems", () => {
	const file = (documentId: string, mime: string) => ({
		documentId,
		url: `/uploads/${documentId}`,
		mime,
		width: 800,
		height: 600,
		alternativeText: null,
		formats: null,
		updatedAt,
	});

	it("keeps images and videos in order, each file once, and skips other types", () => {
		const items = galleryItems(
			[
				file("cover", "image/jpeg"),
				file("clip", "video/mp4"),
				file("cover", "image/jpeg"),
				file("manual", "application/pdf"),
			],
			resolve,
		);
		expect(items.map((item) => [item.type, item.id])).toEqual([
			["image", "cover"],
			["video", "clip"],
		]);
		expect(items[1]).toMatchObject({
			src: `https://cms.test/uploads/clip${v}`,
			mime: "video/mp4",
			width: 800,
			height: 600,
			label: "",
		});
	});
});

describe("mediaItem", () => {
	it("treats blank alternative text as none", () => {
		const blank = {
			documentId: "clip",
			url: "/uploads/clip.mp4",
			mime: "video/mp4",
			width: 800,
			height: 600,
			alternativeText: "   ",
			formats: null,
			updatedAt,
		};
		expect(mediaItem(blank, resolve)).toMatchObject({ type: "video", label: "" });
		expect(mediaItem({ ...blank, mime: "image/jpeg" }, resolve)).toMatchObject({
			type: "image",
			image: { alt: "" },
		});
	});
});

describe("containedSizes", () => {
	const rules = [
		{ media: "(min-width: 80rem)", width: 44, unit: "rem" },
		{ width: 92, unit: "vw" },
	] as const;

	it("keeps the box's widths for an image as wide as the box or wider", () => {
		expect(containedSizes({ width: 1600, height: 900 }, 4 / 3, rules)).toBe(
			"(min-width: 80rem) 44rem, 92vw",
		);
	});

	it("shrinks the widths for an image taller than the box", () => {
		// 3:4 in a 4:3 box fills 9/16 of its width.
		expect(containedSizes({ width: 900, height: 1200 }, 4 / 3, rules)).toBe(
			"(min-width: 80rem) 24.75rem, 51.75vw",
		);
	});

	it("assumes an image of unknown size fills the box", () => {
		expect(containedSizes({ width: null, height: null }, 4 / 3, rules)).toBe(
			"(min-width: 80rem) 44rem, 92vw",
		);
	});
});

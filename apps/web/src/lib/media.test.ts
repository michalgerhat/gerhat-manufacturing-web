import { describe, expect, it } from "vitest";
import { imageData } from "./media";

const resolve = (url: string) => `https://cms.test${url}`;
const format = (url: string, width: number) => ({ url, width, height: width, mime: "", size: 0 });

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
			},
			resolve,
		);
		expect(image).toEqual({
			src: "https://cms.test/o.png",
			srcSet:
				"https://cms.test/t.png 208w, https://cms.test/s.png 500w, https://cms.test/l.png 1000w, https://cms.test/o.png 1200w",
			width: 1200,
			height: 900,
			alt: "A part",
		});
	});

	it("handles images without formats or size, and missing alt text", () => {
		expect(
			imageData(
				{ url: "/o.svg", width: null, height: null, alternativeText: null, formats: null },
				resolve,
			),
		).toEqual({ src: "https://cms.test/o.svg", srcSet: null, width: null, height: null, alt: "" });
	});

	it("leaves out the srcset when the original's width is unknown", () => {
		const image = imageData(
			{
				url: "/o.png",
				width: null,
				height: null,
				alternativeText: null,
				formats: { small: format("/s.png", 500) },
			},
			resolve,
		);
		expect(image.srcSet).toBeNull();
		expect(image.src).toBe("https://cms.test/o.png");
	});

	it("drops a format as wide as the original", () => {
		const image = imageData(
			{
				url: "/o.png",
				width: 500,
				height: 500,
				alternativeText: null,
				formats: { small: format("/s.png", 500) },
			},
			resolve,
		);
		expect(image.srcSet).toBe("https://cms.test/s.png 500w");
	});
});

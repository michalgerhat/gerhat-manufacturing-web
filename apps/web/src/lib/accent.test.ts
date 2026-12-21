import { describe, expect, it } from "vitest";
import { accentTheme, contrast } from "./accent";

const rgb = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const white = rgb("#ffffff");

describe("accentTheme", () => {
	it("uses a dark colour as it is, with white text on it", () => {
		expect(accentTheme("#1E40AF")).toEqual({
			fill: "#1e40af",
			fillHover: expect.any(String),
			onFill: "#ffffff",
			text: "#1e40af",
			textHover: expect.any(String),
			soft: expect.any(String),
		});
	});

	it("keeps a light colour as the fill, with black text on it, and darkens only its text shade", () => {
		const theme = accentTheme("#ffcc00");
		expect(theme?.fill).toBe("#ffcc00");
		expect(theme?.onFill).toBe("#000000");
		const text = rgb(theme?.text ?? "");
		expect(contrast(text, white)).toBeGreaterThanOrEqual(4.5);
		// Same hue: still yellow, only darker.
		expect(text[2]).toBe(0);
		expect(text[1] / text[0]).toBeCloseTo(0.8, 1);
	});

	it("picks whichever text contrasts more with the fill", () => {
		for (const colour of ["#ffcc00", "#00ae42", "#fa6831", "#2b52fe", "#822ef5", "#ffffff"]) {
			const theme = accentTheme(colour);
			const fill = rgb(theme?.fill ?? "");
			const other = theme?.onFill === "#ffffff" ? rgb("#000000") : white;
			expect(contrast(fill, rgb(theme?.onFill ?? ""))).toBeGreaterThanOrEqual(
				contrast(fill, other),
			);
			expect(contrast(rgb(theme?.text ?? ""), white)).toBeGreaterThanOrEqual(4.5);
			// A tinted icon on its tile: at least 3:1, as graphics need.
			expect(contrast(rgb(theme?.text ?? ""), rgb(theme?.soft ?? ""))).toBeGreaterThanOrEqual(3);
		}
	});

	it("keeps text on the fill at 4.5:1 for mid-tones too", () => {
		for (const colour of ["#777777", "#757575", "#808080", "#e5484d", "#3e9b4f", "#0091ff"]) {
			const theme = accentTheme(colour);
			expect(contrast(rgb(theme?.fill ?? ""), rgb(theme?.onFill ?? ""))).toBeGreaterThanOrEqual(
				4.5,
			);
		}
	});

	it("accepts the short form and ignores an alpha byte", () => {
		expect(accentTheme("#036")?.fill).toBe("#003366");
		expect(accentTheme("#003366ff")?.fill).toBe("#003366");
	});

	it("is null without a valid colour", () => {
		for (const value of [null, undefined, "", "blue", "#12345", "rgb(0, 0, 0)"]) {
			expect(accentTheme(value)).toBeNull();
		}
	});
});

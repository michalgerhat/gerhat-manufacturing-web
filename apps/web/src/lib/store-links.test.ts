import { describe, expect, it } from "vitest";
import { storeLinks } from "./store-links";

describe("storeLinks", () => {
	it("trims URLs before checking them and keeps only http(s) ones", () => {
		expect(
			storeLinks([
				{ platform: "etsy", url: "  https://example.com/etsy \n", label: " Buy " },
				{ platform: "other", url: " javascript:alert(1)", label: null },
				{ platform: "printables", url: "https://example.com/p", label: "  " },
			]),
		).toEqual([
			{ platform: "etsy", url: "https://example.com/etsy", label: "Buy" },
			{ platform: "printables", url: "https://example.com/p", label: null },
		]);
	});

	it("handles a missing list", () => {
		expect(storeLinks(undefined)).toEqual([]);
	});
});

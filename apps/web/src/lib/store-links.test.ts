import { describe, expect, it } from "vitest";
import { formatPrice, storeLinks } from "./store-links";

describe("storeLinks", () => {
	it("trims URLs before checking them and keeps only http(s) ones", () => {
		expect(
			storeLinks([
				{ platform: "etsy", url: "  https://example.com/etsy \n", price: null, currency: null },
				{ platform: "other", url: " javascript:alert(1)", price: null, currency: null },
			]),
		).toEqual([{ platform: "etsy", url: "https://example.com/etsy", price: null }]);
	});

	it("reads a price, a decimal sent as a string, and none or 0 as free", () => {
		const url = "https://example.com/p";
		expect(
			storeLinks([
				{ platform: "printables", url, price: 10, currency: "EUR" },
				{ platform: "printables", url, price: "4.99" as unknown as number, currency: "USD" },
				{ platform: "printables", url, price: 25, currency: null },
				{ platform: "printables", url, price: null, currency: "EUR" },
				{ platform: "printables", url, price: 0, currency: "CZK" },
			]).map((link) => link.price),
		).toEqual([
			{ amount: 10, currency: "EUR" },
			{ amount: 4.99, currency: "USD" },
			{ amount: 25, currency: "CZK" },
			null,
			null,
		]);
	});

	it("keeps a coming-soon link without a URL or price, whatever was entered", () => {
		expect(
			storeLinks([
				{ platform: "coming-soon", url: null, price: null, currency: "CZK" },
				{ platform: "coming-soon", url: "https://example.com/secret", price: 99, currency: "CZK" },
				{ platform: "etsy", url: null, price: null, currency: "CZK" },
			]),
		).toEqual([
			{ platform: "coming-soon", url: null, price: null },
			{ platform: "coming-soon", url: null, price: null },
		]);
	});

	it("handles a missing list", () => {
		expect(storeLinks(undefined)).toEqual([]);
	});
});

describe("formatPrice", () => {
	it.each([
		[10, "CZK", "10 Kč", "10 CZK"],
		[4.99, "EUR", "4,99 €", "4.99 EUR"],
		[5, "USD", "5 US$", "5 USD"],
		[1250, "CZK", "1 250 Kč", "1,250 CZK"],
	] as const)("writes %s %s as %s in Czech and %s in English", (amount, currency, cs, en) => {
		// Czech separates with no-break spaces.
		expect(formatPrice({ amount, currency }, "cs").replace(/\s/g, " ")).toBe(cs);
		expect(formatPrice({ amount, currency }, "en")).toBe(en);
	});
});

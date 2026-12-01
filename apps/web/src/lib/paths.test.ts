import { describe, expect, it } from "vitest";
import { isCurrentPath, paths } from "./paths";

describe("paths", () => {
	it("builds locale-prefixed URLs with encoded slugs", () => {
		expect(paths.home("cs")).toBe("/cs");
		expect(paths.category("en", "organizers")).toBe("/en/category/organizers");
		expect(paths.category("en", "šrouby")).toBe("/en/category/%C5%A1rouby");
	});
});

describe("isCurrentPath", () => {
	it("ignores a trailing slash and URL encoding", () => {
		expect(isCurrentPath("/en/category/a/", "/en/category/a")).toBe(true);
		expect(isCurrentPath("/en/category/šrouby", paths.category("en", "šrouby"))).toBe(true);
		expect(isCurrentPath("/en/category/a", "/en/category/a1")).toBe(false);
		expect(isCurrentPath("/", "/")).toBe(true);
	});
});

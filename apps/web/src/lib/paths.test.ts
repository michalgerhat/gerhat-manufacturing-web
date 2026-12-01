import { describe, expect, it } from "vitest";
import { isCurrentPath, paths } from "./paths";

describe("paths", () => {
	it("builds locale-prefixed URLs with encoded slugs", () => {
		expect(paths.home("cs")).toBe("/cs");
		expect(paths.category("en", "organizers")).toBe("/en/category/organizers");
		expect(paths.category("en", "šrouby")).toBe("/en/category/%C5%A1rouby");
		expect(paths.design("cs", "bolt")).toBe("/cs/design/bolt");
	});

	it("adds listing params, leaving out the default order and page 1", () => {
		expect(paths.category("en", "a", {})).toBe("/en/category/a");
		expect(paths.category("en", "a", { page: 1 })).toBe("/en/category/a");
		expect(paths.category("en", "a", { page: 2 })).toBe("/en/category/a?page=2");
		expect(paths.category("en", "a", { sort: "name-desc", page: 3 })).toBe(
			"/en/category/a?sort=name-desc&page=3",
		);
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

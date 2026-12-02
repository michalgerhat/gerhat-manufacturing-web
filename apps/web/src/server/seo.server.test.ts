import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", () => ({
	getRequestUrl: () => new URL("http://internal:3000/en/x"),
}));

const { markdownSummary, siteOrigin } = await import("./seo.server");

describe("siteOrigin", () => {
	beforeEach(() => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it("uses SITE_URL's origin", () => {
		vi.stubEnv("SITE_URL", "https://example.com/some/path");
		expect(siteOrigin()).toBe("https://example.com");
	});

	it("falls back to the request's origin without a valid SITE_URL", () => {
		vi.stubEnv("SITE_URL", "example.com");
		expect(siteOrigin()).toBe("http://internal:3000");
		vi.stubEnv("SITE_URL", "");
		expect(siteOrigin()).toBe("http://internal:3000");
	});
});

describe("markdownSummary", () => {
	it("turns Markdown into a short plain-text description", () => {
		expect(markdownSummary("## Title\n\nSome **bold** text, [a link](https://x.test).")).toBe(
			"Title Some bold text, a link.",
		);
		expect(markdownSummary(null)).toBeNull();
	});
});

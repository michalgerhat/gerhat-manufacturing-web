import { afterEach, describe, expect, it, vi } from "vitest";
import { analyticsConfig } from "./analytics.server";

const ID = "B59E9C65-AE32-47F1-8400-119FCF4861C4";

describe("analyticsConfig", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it("is off without a website ID", () => {
		vi.stubEnv("UMAMI_WEBSITE_ID", "");
		expect(analyticsConfig()).toBeNull();
	});

	it("is off, with a warning, when the ID isn't a UUID", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		vi.stubEnv("UMAMI_WEBSITE_ID", "not-an-id");
		expect(analyticsConfig()).toBeNull();
		expect(warn).toHaveBeenCalledOnce();
	});

	it("limits sending to SITE_URL's hostname", () => {
		vi.stubEnv("UMAMI_WEBSITE_ID", ` ${ID} `);
		vi.stubEnv("SITE_URL", "https://gerhat.cz/");
		expect(analyticsConfig()).toEqual({ websiteId: ID.toLowerCase(), domain: "gerhat.cz" });
		vi.stubEnv("SITE_URL", "");
		expect(analyticsConfig()).toEqual({ websiteId: ID.toLowerCase(), domain: null });
	});
});

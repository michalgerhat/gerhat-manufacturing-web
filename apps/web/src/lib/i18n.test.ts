import { describe, expect, it } from "vitest";
import {
	isLocale,
	localeCookie,
	looksLikeLocale,
	negotiateLocale,
	readCookie,
	switchLocalePath,
	withLocalePrefix,
} from "./i18n";

describe("isLocale", () => {
	it("accepts supported locales only", () => {
		expect(isLocale("en")).toBe(true);
		expect(isLocale("cs")).toBe(true);
		expect(isLocale("de")).toBe(false);
		expect(isLocale("EN")).toBe(false);
		expect(isLocale(undefined)).toBe(false);
	});
});

describe("negotiateLocale", () => {
	it("falls back to the default locale", () => {
		expect(negotiateLocale(undefined)).toBe("en");
		expect(negotiateLocale("")).toBe("en");
		expect(negotiateLocale("de-DE,fr;q=0.8")).toBe("en");
	});

	it("matches a region subtag to its language", () => {
		expect(negotiateLocale("cs-CZ,cs;q=0.9,en;q=0.8")).toBe("cs");
	});

	it("respects quality values over order", () => {
		expect(negotiateLocale("en;q=0.5,cs;q=0.9")).toBe("cs");
		expect(negotiateLocale("de,en;q=0.7,cs;q=0.6")).toBe("en");
	});

	it("ignores ranges with q=0", () => {
		expect(negotiateLocale("cs;q=0,en;q=0.1")).toBe("en");
	});

	it("prefers a valid cookie over the header", () => {
		expect(negotiateLocale("en", "cs")).toBe("cs");
		expect(negotiateLocale("cs", "xx")).toBe("cs");
	});
});

describe("readCookie", () => {
	it("finds a cookie among others", () => {
		expect(readCookie("a=1; lang=cs; b=2", "lang")).toBe("cs");
		expect(readCookie("a=1", "lang")).toBeUndefined();
		expect(readCookie(undefined, "lang")).toBeUndefined();
	});

	it("ignores a malformed value instead of throwing", () => {
		expect(readCookie("lang=%E0%A4%A", "lang")).toBeUndefined();
	});
});

describe("localeCookie", () => {
	it("is a one-year, lax cookie for the whole site, Secure on https", () => {
		expect(localeCookie("cs", true)).toBe(
			"lang=cs; Path=/; Max-Age=31536000; SameSite=Lax; Secure",
		);
		expect(localeCookie("cs", false)).toBe("lang=cs; Path=/; Max-Age=31536000; SameSite=Lax");
	});
});

describe("switchLocalePath", () => {
	it("swaps the locale prefix and keeps the path and query", () => {
		expect(switchLocalePath("/en/category/organizers?sort=name-asc&page=2", "cs")).toBe(
			"/cs/category/organizers?sort=name-asc&page=2",
		);
		expect(switchLocalePath("/cs", "en")).toBe("/en");
		expect(switchLocalePath("/cs/", "en")).toBe("/en/");
	});

	it("goes to the target home when the path has no locale", () => {
		expect(switchLocalePath("/", "cs")).toBe("/cs");
		expect(switchLocalePath("/xx/page", "cs")).toBe("/cs");
	});
});

describe("looksLikeLocale", () => {
	it("matches language codes, with or without a region", () => {
		for (const segment of ["de", "EN", "pt-br", "zh_TW"])
			expect(looksLikeLocale(segment)).toBe(true);
	});

	it("doesn't match page names", () => {
		for (const segment of ["about", "privacy", "design", "faq", "d", "x-y"]) {
			expect(looksLikeLocale(segment)).toBe(false);
		}
	});
});

describe("withLocalePrefix", () => {
	it("prefixes the path and keeps the query", () => {
		expect(withLocalePrefix("/about", "cs")).toBe("/cs/about");
		expect(withLocalePrefix("/category/a?sort=name-asc", "en")).toBe(
			"/en/category/a?sort=name-asc",
		);
	});
});

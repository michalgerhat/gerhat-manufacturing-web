import { afterEach, describe, expect, it, vi } from "vitest";
import { trackEvent, trackerAttributes, UMAMI_CONFIG_SCRIPT } from "./analytics";

type BeforeSend = (type: string, payload: Record<string, unknown> | null) => unknown;

/** Runs the inline config script as the browser would, on a page at `href`. */
function beforeSend(href = "https://gerhat.cz/en/search?q=sroub"): BeforeSend {
	const window: { umamiConfig?: { beforeSend: BeforeSend } } = {};
	new Function("window", "location", UMAMI_CONFIG_SCRIPT)(window, new URL(href));
	if (!window.umamiConfig) throw new Error("the script set no umamiConfig");
	return window.umamiConfig.beforeSend;
}

describe("UMAMI_CONFIG_SCRIPT", () => {
	it("drops the search text from the page URL and the page title", () => {
		expect(
			beforeSend()("event", {
				url: "https://gerhat.cz/en/search?q=%C5%A1roub&page=2",
				title: "Search: šroub | Gerhat Manufacturing",
				referrer: "https://www.google.com/",
				name: "search",
			}),
		).toEqual({
			url: "https://gerhat.cz/en/search?page=2",
			referrer: "https://www.google.com/",
			name: "search",
		});
	});

	it("drops it from a same-site referrer, which Umami sends without the origin", () => {
		// The page after the results: its title may still be the results page's when Umami reads it.
		expect(
			beforeSend()("event", {
				url: "https://gerhat.cz/en/design/hook",
				title: "Search: hook | Gerhat Manufacturing",
				referrer: "/en/search?q=hook",
			}),
		).toEqual({
			url: "https://gerhat.cz/en/design/hook",
			referrer: "/en/search",
		});
	});

	it("keeps everything else: UTM, sort and page parameters, the referring site", () => {
		const payload = {
			url: "https://gerhat.cz/en/category/hooks?sort=title-asc&utm_source=newsletter",
			title: "Hooks | Gerhat Manufacturing",
			referrer: "https://www.google.com/search?q=hooks",
		};
		// A search engine's `q` goes too: what counts is the referring site, not what was searched.
		expect(beforeSend()("event", { ...payload })).toEqual({
			...payload,
			referrer: "https://www.google.com/search",
		});
		const plain = {
			url: "https://gerhat.cz/en/category/hooks?sort=title-asc&utm_source=newsletter",
			title: "Hooks",
			referrer: "",
		};
		expect(beforeSend()("event", { ...plain })).toEqual(plain);
	});

	it("passes through what it can't read", () => {
		expect(beforeSend()("event", null)).toBeNull();
		expect(beforeSend()("event", { url: "http://[bad", title: "x" })).toEqual({
			url: "http://[bad",
			title: "x",
		});
	});
});

describe("trackerAttributes", () => {
	it("loads the first-party tracker, deferred, sending only from the site's hostname", () => {
		expect(
			trackerAttributes({ websiteId: "b59e9c65-ae32-47f1-8400-119fcf4861c4", domain: "gerhat.cz" }),
		).toEqual({
			src: "/_s/script.js",
			defer: true,
			"data-website-id": "b59e9c65-ae32-47f1-8400-119fcf4861c4",
			"data-host-url": "/_s",
			"data-domains": "gerhat.cz",
		});
		expect(trackerAttributes({ websiteId: "id", domain: null })).not.toHaveProperty("data-domains");
	});
});

describe("trackEvent", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("sends through the tracker when it is there", () => {
		const track = vi.fn(() => Promise.resolve());
		vi.stubGlobal("window", { umami: { track } });
		trackEvent("store_click", { platform: "printables" });
		expect(track).toHaveBeenCalledWith("store_click", { platform: "printables" });
	});

	it("waits for a tracker that hasn't run yet, and does nothing without one", () => {
		const tracker = new EventTarget();
		const querySelector = vi.fn((selector: string) =>
			selector === 'script[src="/_s/script.js"]' ? tracker : null,
		);
		const window: { umami?: { track: ReturnType<typeof vi.fn> } } = {};
		vi.stubGlobal("window", window);
		vi.stubGlobal("document", { querySelector });
		trackEvent("search", { results: 2 });

		const track = vi.fn(() => Promise.resolve());
		window.umami = { track };
		tracker.dispatchEvent(new Event("load"));
		expect(track).toHaveBeenCalledExactlyOnceWith("search", { results: 2 });

		querySelector.mockReturnValue(null);
		delete window.umami;
		expect(() => trackEvent("search", { results: 0 })).not.toThrow();
	});

	it("ignores a failed request", async () => {
		const track = vi.fn(() => Promise.reject(new Error("offline")));
		vi.stubGlobal("window", { umami: { track } });
		trackEvent("search", { results: 1 });
		await expect(track.mock.results[0]?.value).rejects.toThrow("offline");
	});
});

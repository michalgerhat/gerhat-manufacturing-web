import { expect, type Locator, type Page, test } from "@playwright/test";
import { E2E_ANALYTICS_PORT, E2E_UMAMI_WEBSITE_ID } from "./env.ts";

/**
 * Umami, on the e2e server that has it configured. In production Caddy passes `/_s/` to Umami;
 * here a stand-in tracker answers `/_s/script.js`. Like Umami's, it reads its settings from its
 * script tag, sends a page view on load, offers `umami.track()` and runs every payload through
 * `window.umamiConfig.beforeSend` before posting it to `/_s/api/send`, where the test collects
 * it. (It doesn't count client-side navigation; the real tracker does.)
 */
test.use({ baseURL: `http://localhost:${E2E_ANALYTICS_PORT}` });

const TRACKER = `(() => {
	window.trackerRuns = (window.trackerRuns || 0) + 1;
	const script = document.currentScript;
	const endpoint = script.getAttribute("data-host-url") + "/api/send";
	const domains = (script.getAttribute("data-domains") || "").split(",");
	const payload = () => ({
		website: script.getAttribute("data-website-id"),
		url: location.href,
		title: document.title,
		referrer: document.referrer,
	});
	const send = async (body) => {
		if (domains[0] && !domains.includes(location.hostname)) return;
		const before = window.umamiConfig && window.umamiConfig.beforeSend;
		const sent = before ? await before("event", body) : body;
		if (!sent) return;
		const request = { type: "event", payload: sent };
		await fetch(endpoint, { method: "POST", keepalive: true, body: JSON.stringify(request) });
	};
	window.umami = { track: (name, data) => send({ ...payload(), name, data }) };
	send(payload());
})();`;

interface Sent {
	website: string;
	url: string;
	title?: string;
	referrer?: string;
	name?: string;
	data?: Record<string, unknown>;
}

/** Serves the stand-in tracker and collects what it sends. */
async function umami(page: Page): Promise<Sent[]> {
	const sent: Sent[] = [];
	await page.route("**/_s/script.js", (route) =>
		route.fulfill({ contentType: "text/javascript", body: TRACKER }),
	);
	await page.route("**/_s/api/send", (route) => {
		sent.push(JSON.parse(route.request().postData() ?? "{}").payload);
		return route.fulfill({ json: {} });
	});
	return sent;
}

const fakeStore = (page: Page) =>
	page.route("https://example.com/**", (route) =>
		route.fulfill({ contentType: "text/html", body: "<title>Store</title>" }),
	);

const pageViews = (sent: Sent[]) => sent.filter((payload) => !payload.name);
const eventData = (sent: Sent[], name: string) =>
	sent.filter((payload) => payload.name === name).map((payload) => payload.data);

/**
 * Waits until React has hydrated `link`: the store click is counted by its `onClick`, so a
 * click on the server-rendered link before that would open the store uncounted.
 */
const hydrated = (link: Locator) =>
	expect
		.poll(() =>
			link.evaluate((element) =>
				Object.keys(element).some((key) => key.startsWith("__reactProps")),
			),
		)
		.toBe(true);

const origin = `http://localhost:${E2E_ANALYTICS_PORT}`;

test("pages load the first-party tracker and send a page view", async ({ page }) => {
	const sent = await umami(page);
	await page.goto("/cs/category/category-a");
	const tracker = page.locator('script[src="/_s/script.js"]');
	await expect(tracker).toHaveAttribute("data-website-id", E2E_UMAMI_WEBSITE_ID);
	await expect(tracker).toHaveAttribute("data-host-url", "/_s");
	await expect(tracker).toHaveAttribute("data-domains", "localhost");
	await expect(tracker).toHaveAttribute("defer", "");
	await expect
		.poll(() => pageViews(sent))
		.toEqual([
			{
				website: E2E_UMAMI_WEBSITE_ID,
				url: `${origin}/cs/category/category-a`,
				title: "[cs] Category A | Gerhat Manufacturing",
				referrer: "",
			},
		]);
});

const trackerRuns = (page: Page) =>
	page.evaluate(() => (window as { trackerRuns?: number }).trackerRuns);

test("the tracker runs once and stays through client-side navigation", async ({ page }) => {
	await umami(page);
	await page.goto("/en");
	await expect.poll(() => trackerRuns(page)).toBe(1);
	await page.getByRole("contentinfo").getByRole("link", { name: "About me" }).click();
	await expect(page).toHaveURL(/\/en\/about$/);
	await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
	await expect(page).toHaveURL(/\/en\/privacy$/);
	await expect(page.locator('script[src="/_s/script.js"]')).toHaveCount(1);
	expect(await trackerRuns(page)).toBe(1);
});

test("a click on a store button is counted, and the store still opens", async ({ page }) => {
	const sent = await umami(page);
	await fakeStore(page);
	await page.goto("/en/design/standard-design-1");
	await expect.poll(() => pageViews(sent).length).toBe(1);
	const link = page.getByRole("main").getByRole("link", { name: "Printables" });
	await hydrated(link);
	await link.click();
	await expect(page).toHaveURL("https://example.com/printables/item");
	await expect(page).toHaveTitle("Store");
	// The keepalive request may reach the route after the store has opened.
	await expect
		.poll(() => eventData(sent, "store_click"))
		.toEqual([{ design: "standard-design-1", platform: "printables", locale: "en" }]);
});

test("a middle click on a store button opens a tab and is counted", async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) < 1024, "touch screens have no middle button");
	const sent = await umami(page);
	await fakeStore(page);
	await page.goto("/en/design/standard-design-1");
	await expect.poll(() => pageViews(sent).length).toBe(1);
	const link = page.getByRole("main").getByRole("link", { name: "Printables" });
	await hydrated(link);
	const tab = page.context().waitForEvent("page");
	await link.click({ button: "middle" });
	await expect(await tab).toHaveURL("https://example.com/printables/item");
	await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
	await expect
		.poll(() => eventData(sent, "store_click"))
		.toEqual([{ design: "standard-design-1", platform: "printables", locale: "en" }]);
});

test("Enter on a halo design's store button is counted too", async ({ page }) => {
	const sent = await umami(page);
	await fakeStore(page);
	await page.goto("/cs/design/halo-design");
	await expect.poll(() => pageViews(sent).length).toBe(1);
	const link = page
		.getByRole("region", { name: "[cs] Get it" })
		.getByRole("link", { name: "Printables" });
	await hydrated(link);
	await link.press("Enter");
	await expect(page).toHaveURL("https://example.com/printables/item");
	// The keepalive request may reach the route after the store has opened.
	await expect
		.poll(() => eventData(sent, "store_click"))
		.toEqual([{ design: "halo-design", platform: "printables", locale: "cs" }]);
});

test("a search from the header is counted by its length and results, not its text", async ({
	page,
}) => {
	const sent = await umami(page);
	await page.goto("/en");
	await expect.poll(() => pageViews(sent).length).toBe(1);
	await page.getByRole("button", { name: "Search" }).click();
	const field = page.getByRole("dialog").getByRole("combobox");
	await field.fill("standard design");
	await field.press("Enter");
	await expect(page).toHaveURL(/\/en\/search\?q=standard\+design$/);

	await expect
		.poll(() => eventData(sent, "search"))
		.toEqual([{ query_length: 15, results: expect.any(Number), locale: "en" }]);
	expect(eventData(sent, "search")[0]?.results).toBeGreaterThan(0);
	const search = sent.find((payload) => payload.name === "search");
	expect(search?.url).toBe(`${origin}/en/search`);
	expect(search).not.toHaveProperty("title");
});

test("a results page's own page view leaves out the query", async ({ page }) => {
	const sent = await umami(page);
	await page.goto("/cs/search?q=zzzz&utm_source=test");
	await expect
		.poll(() => eventData(sent, "search"))
		.toEqual([{ query_length: 4, results: 0, locale: "cs" }]);
	await expect.poll(() => pageViews(sent).length).toBe(1);
	expect(pageViews(sent)[0]).toEqual({
		website: E2E_UMAMI_WEBSITE_ID,
		url: `${origin}/cs/search?utm_source=test`,
		referrer: "",
	});
	for (const payload of sent) expect(JSON.stringify(payload)).not.toContain("zzzz");
});

test("coming back to the results isn't another search", async ({ page }) => {
	const sent = await umami(page);
	await page.goto("/en/search?q=standard+design");
	await expect.poll(() => eventData(sent, "search").length).toBe(1);
	await page
		.getByRole("main")
		.getByRole("link", { name: "[en] Standard design 1" })
		.first()
		.click();
	await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
	await page.goBack();
	await expect(page).toHaveURL(/\/en\/search\?q=standard\+design$/);
	await expect(
		page.getByRole("main").getByRole("link", { name: "[en] Standard design 1" }).first(),
	).toBeVisible();
	await page.waitForLoadState("networkidle");
	expect(eventData(sent, "search")).toHaveLength(1);
});

test("a later page of results isn't another search", async ({ page }) => {
	const sent = await umami(page);
	await page.goto("/en/search?q=item&page=2");
	await expect.poll(() => pageViews(sent).length).toBe(1);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Search");
	// Hydrated, with nothing left to send.
	await page.waitForLoadState("networkidle");
	expect(eventData(sent, "search")).toEqual([]);
});

test("the privacy note describes the statistics", async ({ page }) => {
	await page.goto("/en/privacy");
	await expect(page.getByRole("heading", { name: "Visit statistics" })).toBeVisible();
	await page.goto("/cs/privacy");
	await expect(page.getByRole("heading", { name: "Statistiky návštěvnosti" })).toBeVisible();
});

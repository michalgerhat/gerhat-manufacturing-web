import { expect, type Locator, type Page, test } from "@playwright/test";
import { hydrated } from "./hydrated";
import { openLanguageSwitch } from "./language-switch";

/**
 * Every interactive element is activated the way visitors do it (mouse click, keyboard) and the
 * outcome is asserted: the URL and the page that loads. Seeing a link, or focusing it, does not
 * prove a click reaches it (header dropdown links once closed the menu on mouse-down).
 */

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** Below `md` a design lane is a grid instead of a scrolling row. */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

const featuredSection = (page: Page) => page.getByRole("region", { name: "[en] Featured designs" });
const featuredLane = (page: Page) => featuredSection(page).getByRole("list");
const richSection = (page: Page) => page.getByRole("region", { name: "[en] Rich lane heading" });

/** Whether a lane is still moving (two frames apart). */
const isScrolling = (lane: Locator) =>
	lane.evaluate(
		(list) =>
			new Promise<boolean>((resolve) => {
				const before = list.scrollLeft;
				requestAnimationFrame(() =>
					requestAnimationFrame(() => resolve(list.scrollLeft !== before)),
				);
			}),
	);

/**
 * Runs `move` (a step that scrolls the lane) and waits until the lane has moved and come to rest.
 * Checking `isScrolling` right after the step isn't enough: the smooth scroll may not have started
 * yet, and the next step would then go from a target that is already the end, and wrap around.
 */
async function moveAndSettle(lane: Locator, move: () => Promise<void>) {
	const scrollLeft = () => lane.evaluate((list) => list.scrollLeft);
	const before = await scrollLeft();
	await move();
	await expect.poll(scrollLeft).not.toBe(before);
	await expect.poll(() => isScrolling(lane)).toBe(false);
}

/** Whether a lane's card (by index, negative from the end) is wholly inside the lane's box. */
const cardInView = (lane: Locator, index: number) =>
	lane.evaluate((list, at) => {
		const card = list.children[at < 0 ? list.children.length + at : at]?.getBoundingClientRect();
		const box = list.getBoundingClientRect();
		return !!card && card.left >= box.left - 1 && card.right <= box.right + 1;
	}, index);

/** Where a lane's card (by index) starts, in whole pixels from the lane's left edge. */
const cardLeft = (lane: Locator, index: number) =>
	lane.evaluate(
		(list, at) =>
			Math.round(
				(list.children[at]?.getBoundingClientRect().left ?? Number.NaN) -
					list.getBoundingClientRect().left,
			),
		index,
	);

/**
 * A real touch swipe from right to left across `target`, through CDP. The finger travels the
 * full width: headless Chromium doesn't run the snap animation after the finger lifts, so a
 * shorter swipe would stop between slides there.
 */
async function swipeLeft(page: Page, target: Locator) {
	const box = await target.boundingBox();
	if (!box) throw new Error("swipe target not laid out");
	const y = box.y + box.height / 2;
	const client = await page.context().newCDPSession(page);
	const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number) =>
		client.send("Input.dispatchTouchEvent", {
			type,
			touchPoints: type === "touchEnd" ? [] : [{ x, y }],
		});
	const start = box.x + box.width * 0.95;
	for (let step = 0; step <= 10; step++) {
		await touch(step === 0 ? "touchStart" : "touchMove", start - (box.width * step) / 10);
	}
	// Rest the finger before lifting it, so there's no fling: Chromium would spend the next tap
	// stopping the fling instead of activating what's under it.
	for (let rest = 0; rest < 4; rest++) {
		await touch("touchMove", start - box.width);
		await page.waitForTimeout(50);
	}
	await touch("touchEnd", 0);
}

test.describe("header", () => {
	test("site name goes home", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page.getByRole("banner").getByRole("link", { name: "Gerhat Manufacturing home" }).click();
		await expect(page).toHaveURL(/\/en$/);
		await expect(h1(page)).toHaveText("[en] Home hero heading");
	});

	test("a top-level link without a dropdown navigates", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		await page
			.getByRole("navigation", { name: "Main navigation" })
			.getByRole("link", { name: "[en] Category D with a longer name" })
			.click();
		await expect(page).toHaveURL(/\/en\/category\/category-d$/);
		await expect(h1(page)).toHaveText("[en] Category D with a longer name");
	});

	test("a dropdown link opened by hover navigates on click", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		const nav = page.getByRole("navigation", { name: "Main navigation" });
		await nav.getByRole("link", { name: "[en] Category A", exact: true }).hover();
		await nav.getByRole("link", { name: "[en] Category A2", exact: true }).click();
		await expect(page).toHaveURL(/\/en\/category\/category-a2$/);
		await expect(h1(page)).toHaveText("[en] Category A2");
	});

	test("a category with a dropdown is a link to its page", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		const nav = page.getByRole("navigation", { name: "Main navigation" });
		const link = nav.getByRole("link", { name: "[en] Category B", exact: true });
		await link.hover();
		await expect(nav.getByRole("link", { name: "[en] Category B1" })).toBeVisible();
		await link.click();
		await expect(page).toHaveURL(/\/en\/category\/category-b$/);
		await expect(h1(page)).toHaveText("[en] Category B");
	});

	test("moving the pointer slowly down from a category into its list keeps it open", async ({
		page,
	}) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		const nav = page.getByRole("navigation", { name: "Main navigation" });
		const link = nav.getByRole("link", { name: "[en] Category A", exact: true });
		const child = nav.getByRole("link", { name: "[en] Category A1" });
		await link.hover();
		await expect(child).toBeVisible();
		// Pixel by pixel across the gap between the item and its list (once, a 1px row closed it).
		const from = await link.boundingBox();
		const to = await child.boundingBox();
		if (!from || !to) throw new Error("missing link or list");
		const x = from.x + 20;
		for (let y = from.y + from.height / 2; y <= to.y + to.height / 2; y += 1) {
			await page.mouse.move(x, y);
		}
		await expect(child).toBeVisible();
		await page.mouse.click(x, to.y + to.height / 2);
		await expect(page).toHaveURL(/\/en\/category\/category-a1$/);
	});

	test("a hover-opened dropdown closes when the pointer leaves", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		const nav = page.getByRole("navigation", { name: "Main navigation" });
		await nav.getByRole("link", { name: "[en] Category A", exact: true }).hover();
		const child = nav.getByRole("link", { name: "[en] Category A1" });
		await expect(child).toBeVisible();
		await page.getByRole("heading", { level: 1 }).hover();
		await expect(child).toBeHidden();
	});

	test("a dropdown link navigates with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		await hydrated(page);
		await page.getByRole("link", { name: "Gerhat Manufacturing home" }).focus();
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/category\/category-a1$/);
		await expect(h1(page)).toHaveText("[en] Category A1");
	});

	test("the About link opens the About page", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/cs/category/category-a");
		const header = page.getByRole("banner");
		await header.getByRole("link", { name: "O mně" }).click();
		await expect(page).toHaveURL(/\/cs\/about$/);
		await expect(h1(page)).toHaveText("[cs] Hero heading");
		await expect(header.getByRole("link", { name: "O mně" })).toHaveAttribute(
			"aria-current",
			"page",
		);
	});

	test("the About link works with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		await page.getByRole("banner").getByRole("link", { name: "About me" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/about$/);
		await expect(h1(page)).toHaveText("[en] Hero heading");
	});

	test("the drawer's About link opens the About page", async ({ page }) => {
		test.skip(!isMobile(page), "mobile navigation");
		await page.goto("/en");
		await page.getByRole("button", { name: "Menu" }).click();
		await page
			.getByRole("dialog", { name: "Menu" })
			.getByRole("link", { name: "About me" })
			.click();
		await expect(page).toHaveURL(/\/en\/about$/);
		await expect(h1(page)).toHaveText("[en] Hero heading");
	});

	test("the language dropdown shows the current language and switches on click", async ({
		page,
	}) => {
		await page.goto("/cs/category/category-a");
		await openLanguageSwitch(page);
		const current = page.getByRole("link", { name: "Čeština" }).filter({ visible: true });
		await expect(current).toHaveAttribute("aria-current", "true");
		await page.getByRole("link", { name: "English" }).filter({ visible: true }).click();
		await expect(page).toHaveURL(/\/en\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[en] Category A");
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});

	test("the language dropdown works with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "desktop header");
		await page.goto("/en/category/category-a");
		const button = page.getByRole("banner").getByRole("button", { name: "Language: English" });
		await button.focus();
		await page.keyboard.press("Enter");
		const czech = page.getByRole("banner").getByRole("link", { name: "Čeština" });
		await expect(czech).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(czech).toBeHidden();
		await expect(button).toBeFocused();
		await page.keyboard.press("Enter");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await expect(czech).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/cs\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[cs] Category A");
	});

	test("Escape in the drawer closes the language list, then the drawer", async ({ page }) => {
		test.skip(!isMobile(page), "mobile navigation");
		await page.goto("/en");
		await openLanguageSwitch(page);
		const drawer = page.getByRole("dialog", { name: "Menu" });
		const czech = drawer.getByRole("link", { name: "Čeština" });
		await expect(czech).toBeVisible();
		// The list lines up with the button's start, not with the drawer's far edge.
		const button = await drawer.getByRole("button", { name: "Language: English" }).boundingBox();
		const list = await drawer.getByRole("list", { name: "Language" }).boundingBox();
		expect(Math.abs((list?.x ?? 0) - (button?.x ?? 0))).toBeLessThan(2);
		await page.keyboard.press("Escape");
		await expect(czech).toBeHidden();
		await expect(drawer).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(drawer).toBeHidden();
	});
});

test("a footer category link navigates", async ({ page }) => {
	await page.goto("/cs");
	await page.getByRole("contentinfo").getByRole("link", { name: "[cs] Category B" }).click();
	await expect(page).toHaveURL(/\/cs\/category\/category-b$/);
	await expect(h1(page)).toHaveText("[cs] Category B");
});

test.describe("footer", () => {
	test("the About link opens the About page", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page.getByRole("contentinfo").getByRole("link", { name: "About me" }).click();
		await expect(page).toHaveURL(/\/en\/about$/);
		await expect(h1(page)).toHaveText("[en] Hero heading");
	});

	test("the Privacy link opens the privacy note", async ({ page }) => {
		await page.goto("/cs");
		await page.getByRole("contentinfo").getByRole("link", { name: "Soukromí" }).click();
		await expect(page).toHaveURL(/\/cs\/privacy$/);
		await expect(h1(page)).toHaveText("Ochrana soukromí");
	});

	test("the AI disclosure link opens the disclosure", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page.getByRole("contentinfo").getByRole("link", { name: "AI disclosure" }).click();
		await expect(page).toHaveURL(/\/en\/ai-disclosure$/);
		await expect(h1(page)).toHaveText("AI disclosure");
	});

	test("the footer links work with the keyboard", async ({ page }) => {
		await page.goto("/en");
		await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/privacy$/);
		await expect(h1(page)).toHaveText("Privacy");

		await page.getByRole("contentinfo").getByRole("link", { name: "AI disclosure" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/ai-disclosure$/);
		await expect(h1(page)).toHaveText("AI disclosure");
	});
});

test.describe("home page", () => {
	test("the hero's call to action navigates", async ({ page }) => {
		await page.goto("/en");
		await page.getByRole("main").getByRole("link", { name: "[en] Hero action" }).click();
		await expect(page).toHaveURL(/\/en\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[en] Category A");
	});

	test("clicking a featured design card opens the design", async ({ page }) => {
		await page.goto("/en");
		const section = page.getByRole("region", { name: "[en] Featured designs" });
		// A point on the cover, not the title: the title link's overlay covers the whole card.
		await section
			.getByRole("article")
			.nth(2)
			.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/en\/design\/standard-design-2$/);
		await expect(h1(page)).toHaveText("[en] Standard design 2");
	});

	test("a mouse's sideways wheel moves a lane one card per notch", async ({ page }) => {
		test.skip(isPhone(page), "a grid below md");
		await page.goto("/en");
		const lane = featuredLane(page);
		const start = await cardLeft(lane, 0);
		expect(await cardInView(lane, -1)).toBe(false);
		await lane.hover();
		// Shift + wheel is how a mouse without a horizontal wheel scrolls sideways: one notch, one card.
		await page.keyboard.down("Shift");
		await page.mouse.wheel(0, 100);
		await page.keyboard.up("Shift");
		await expect.poll(() => cardLeft(lane, 1)).toBe(start);
		await expect.poll(() => isScrolling(lane)).toBe(false);
		// A tilt wheel's notches, one after another, until the last card is in view.
		for (let notch = 0; notch < 8 && !(await cardInView(lane, -1)); notch++) {
			await moveAndSettle(lane, () => page.mouse.wheel(100, 0));
		}
		expect(await cardInView(lane, -1)).toBe(true);
		await lane
			.getByRole("article")
			.last()
			.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/en\/design\/standard-design-5$/);
		await expect(h1(page)).toHaveText("[en] Standard design 5");
	});

	test("a lane's next and previous buttons move it a card at a time and wrap around", async ({
		page,
	}) => {
		test.skip(isMobile(page), "mouse");
		await page.goto("/en");
		const lane = featuredLane(page);
		const next = featuredSection(page).getByRole("button", { name: "Next designs" });
		const previous = featuredSection(page).getByRole("button", { name: "Previous designs" });
		const start = await cardLeft(lane, 0);
		await lane.hover();
		// One card: the second takes the first one's place.
		await next.click();
		await expect.poll(() => cardLeft(lane, 1)).toBe(start);
		expect(await cardInView(lane, 0)).toBe(false);
		await previous.click();
		await expect.poll(() => cardLeft(lane, 0)).toBe(start);
		// Next until the end, where it starts over.
		for (let press = 0; press < 7 && !(await cardInView(lane, -1)); press++) {
			await moveAndSettle(lane, () => next.click());
		}
		expect(await cardInView(lane, -1)).toBe(true);
		await next.click();
		await expect.poll(() => cardLeft(lane, 0)).toBe(start);
		// Previous from the start jumps to the end.
		await previous.click();
		await expect.poll(() => cardInView(lane, -1)).toBe(true);
		await lane
			.getByRole("article")
			.last()
			.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/en\/design\/standard-design-5$/);
	});

	test("a lane shows a fade at each edge it can scroll towards", async ({ page }) => {
		test.skip(isPhone(page), "a grid below md");
		await page.goto("/en");
		const frame = featuredLane(page).locator("..");
		const [start, end] = [
			frame.locator("[aria-hidden]").first(),
			frame.locator("[aria-hidden]").last(),
		];
		await expect(start).toHaveCSS("opacity", "0");
		await expect(end).toHaveCSS("opacity", "1");
		await featuredLane(page).evaluate((list) =>
			list.scrollTo({ left: list.scrollWidth, behavior: "instant" }),
		);
		await expect(start).toHaveCSS("opacity", "1");
		await expect(end).toHaveCSS("opacity", "0");
	});

	test("a lane reaches the screen's edges, its first card in the page column", async ({ page }) => {
		test.skip(isPhone(page), "a grid below md");
		await page.setViewportSize({ width: 1600, height: 900 });
		await page.goto("/en");
		const lane = featuredLane(page);
		const laneBox = await lane.boundingBox();
		const headingBox = await page
			.getByRole("heading", { name: "[en] Featured designs" })
			.boundingBox();
		const firstCard = await lane.getByRole("article").first().boundingBox();
		expect(laneBox?.x).toBe(0);
		expect(Math.round(laneBox?.width ?? 0)).toBe(
			await page.evaluate(() => document.documentElement.clientWidth),
		);
		expect(Math.abs((firstCard?.x ?? 0) - (headingBox?.x ?? 0))).toBeLessThanOrEqual(1);
	});

	test("a lane's buttons work with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "mouse and keyboard");
		await page.goto("/en");
		const lane = featuredLane(page);
		const start = await cardLeft(lane, 0);
		await featuredSection(page).getByRole("button", { name: "Next designs" }).focus();
		await page.keyboard.press("Enter");
		await expect.poll(() => cardLeft(lane, 1)).toBe(start);
	});

	test("a short lane and touch screens get no lane buttons", async ({ page }) => {
		await page.goto("/en");
		await expect(
			page.getByRole("region", { name: "[en] New designs" }).getByRole("button"),
		).toHaveCount(0);
		if (isMobile(page)) {
			for (const section of [featuredSection(page), richSection(page)]) {
				await expect(section.getByRole("button", { name: "Next designs" })).toBeHidden();
			}
		}
	});

	test("a rich lane pages beside its media, never over it", async ({ page }) => {
		test.skip(isMobile(page), "mouse");
		await page.goto("/en");
		const section = richSection(page);
		const lane = section.getByRole("list");
		const media = section.getByRole("img", { name: "Placeholder rich-lane" });
		const mediaBox = await media.boundingBox();
		const mediaEnd = (mediaBox?.x ?? 0) + (mediaBox?.width ?? 0);
		// The first card starts where the media has faded out.
		const firstBox = await lane.getByRole("article").first().boundingBox();
		expect(firstBox?.x ?? 0).toBeGreaterThanOrEqual(mediaEnd - 1);
		// The previous button sits at the first card's edge, not out over the media.
		const previousBox = await section
			.getByRole("button", { name: "Previous designs" })
			.boundingBox();
		expect(
			Math.abs((previousBox?.x ?? 0) + (previousBox?.width ?? 0) / 2 - (firstBox?.x ?? 0)),
		).toBeLessThanOrEqual(12);
		await lane.hover();
		const start = await cardLeft(lane, 0);
		await section.getByRole("button", { name: "Next designs" }).click();
		await expect.poll(() => cardLeft(lane, 1)).toBe(start);
		// The card that scrolled away is gone, not left over the media.
		await expect(lane.getByRole("listitem").first()).toHaveCSS("opacity", "0");
		// Previous back to the start, then a card opens its design.
		await section.getByRole("button", { name: "Previous designs" }).click();
		await expect.poll(() => cardInView(lane, 0)).toBe(true);
		await lane
			.getByRole("article")
			.first()
			.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
		await expect(h1(page)).toHaveText("[en] Standard design 1");
	});

	test("a rich lane's cards open their designs on phones and tablets", async ({ page }) => {
		await page.goto("/en");
		const section = richSection(page);
		await section.getByRole("link", { name: "[en] Standard design 2" }).click();
		await expect(page).toHaveURL(/\/en\/design\/standard-design-2$/);
		await expect(h1(page)).toHaveText("[en] Standard design 2");
	});

	test("a rich lane's button opens its link", async ({ page }) => {
		await page.goto("/en");
		await richSection(page).getByRole("link", { name: "[en] Rich lane action" }).click();
		await expect(page).toHaveURL(/\/en\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[en] Category A");
	});

	test("a rich lane's button opens its link with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "desktop keyboard");
		await page.goto("/en");
		await richSection(page).getByRole("link", { name: "[en] Rich lane action" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[en] Category A");
	});

	test("tabbing through a lane brings each card into view", async ({ page }) => {
		test.skip(isMobile(page), "desktop keyboard");
		await page.goto("/en");
		const lane = featuredLane(page);
		const link = lane.getByRole("link", { name: "[en] Standard design 5" });
		await link.focus();
		await expect.poll(() => cardInView(lane, -1)).toBe(true);
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/design\/standard-design-5$/);
	});

	test("clicking a category card opens the category", async ({ page }) => {
		await page.goto("/cs");
		const section = page.getByRole("region", { name: "Procházet podle kategorií" });
		await section
			.getByRole("article")
			.first()
			.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/cs\/category\/category-d$/);
		await expect(h1(page)).toHaveText("[cs] Category D with a longer name");
	});

	test("a category card opens with the keyboard", async ({ page }) => {
		await page.goto("/en");
		await page
			.getByRole("region", { name: "Browse by category" })
			.getByRole("link", { name: "[en] Category B", exact: true })
			.focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/category\/category-b$/);
		await expect(h1(page)).toHaveText("[en] Category B");
	});
});

test("a category link on the 404 page navigates", async ({ page }) => {
	await page.goto("/en/does-not-exist");
	await page
		.getByRole("navigation", { name: "Browse the categories" })
		.getByRole("link", { name: "[en] Category B" })
		.click();
	await expect(page).toHaveURL(/\/en\/category\/category-b$/);
	await expect(h1(page)).toHaveText("[en] Category B");
});

test("the privacy note's e-mail link writes to the contact address", async ({ page }) => {
	await page.goto("/en/privacy");
	// A mailto: link hands over to the mail app, which a browser test can't follow.
	await expect(
		page.getByRole("main").getByRole("link", { name: "hello@example.com" }),
	).toHaveAttribute("href", "mailto:hello@example.com");
});

test("the AI disclosure's GitHub link opens the source code", async ({ page }) => {
	// GitHub itself isn't reachable from the tests: answer for it and check the visitor lands there.
	const source = "https://github.com/michalgerhat/gerhat-manufacturing-web";
	await page.route(source, (route) =>
		route.fulfill({ contentType: "text/html", body: "<title>Source</title>" }),
	);
	await page.goto("/cs/ai-disclosure");
	await page.getByRole("main").getByRole("link", { name: "GitHubu" }).click();
	await expect(page).toHaveURL(source);
});

test.describe("category page", () => {
	test("the breadcrumbs' logo goes to the home page", async ({ page }) => {
		await page.goto("/cs/category/category-a2");
		await page
			.getByRole("navigation", { name: "Drobečková navigace" })
			.getByRole("link", { name: "Úvod" })
			.click();
		await expect(page).toHaveURL(/\/cs$/);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	});

	test("a breadcrumb link navigates to the ancestor", async ({ page }) => {
		await page.goto("/en/category/category-a2a");
		await page
			.getByRole("navigation", { name: "Breadcrumbs" })
			.getByRole("link", { name: "[en] Category A", exact: true })
			.click();
		await expect(page).toHaveURL(/\/en\/category\/category-a$/);
		await expect(h1(page)).toHaveText("[en] Category A");
	});

	test("a sub-category chip navigates", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page
			.getByRole("navigation", { name: "Subcategories" })
			.getByRole("link", { name: "[en] Category A2" })
			.click();
		await expect(page).toHaveURL(/\/en\/category\/category-a2$/);
		await expect(h1(page)).toHaveText("[en] Category A2");
	});

	test("a page number navigates", async ({ page }) => {
		await page.goto("/en/category/category-d");
		await page
			.getByRole("navigation", { name: "Pages" })
			.getByRole("link", { name: "Page 2" })
			.click();
		await expect(page).toHaveURL(/\/en\/category\/category-d\?page=2$/);
		await expect(page.getByRole("main").getByRole("article")).toHaveCount(6);
	});

	test("clicking anywhere on a card opens the design", async ({ page }) => {
		await page.goto("/en/category/category-a2");
		const card = page.getByRole("main").getByRole("article").first();
		// A point on the cover image, not the title: the title link's overlay covers the whole card,
		// so the image itself never receives the click.
		await card.click({ position: { x: 20, y: 20 } });
		await expect(page).toHaveURL(/\/en\/design\/standard-design-3$/);
		await expect(h1(page)).toHaveText("[en] Standard design 3");
	});
});

test.describe("design page", () => {
	const status = (page: Page) => page.getByRole("status").filter({ hasText: /Image/ });
	const thumbnails = (page: Page) => page.getByRole("navigation", { name: "Choose an item" });

	test("a breadcrumb link navigates to the category", async ({ page }) => {
		await page.goto("/en/design/standard-design-3");
		await page
			.getByRole("navigation", { name: "Breadcrumbs" })
			.getByRole("link", { name: "[en] Category A2", exact: true })
			.click();
		await expect(page).toHaveURL(/\/en\/category\/category-a2$/);
		await expect(h1(page)).toHaveText("[en] Category A2");
	});

	test("a related design card navigates", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		await page
			.getByRole("region", { name: "Related designs" })
			.getByRole("link", { name: "[en] Standard design 2" })
			.click();
		await expect(page).toHaveURL(/\/en\/design\/standard-design-2$/);
		await expect(h1(page)).toHaveText("[en] Standard design 2");
	});

	test("a related design picked in the CMS navigates", async ({ page }) => {
		await page.goto("/en/design/standard-design-4");
		await page
			.getByRole("region", { name: "Related designs" })
			.getByRole("link", { name: "[en] Halo design" })
			.click();
		await expect(page).toHaveURL(/\/en\/design\/halo-design$/);
		await expect(h1(page)).toHaveText("[en] Halo design");
	});

	test("a store link opens the store in a new tab", async ({ page }) => {
		await page
			.context()
			.route("https://example.com/**", (route) =>
				route.fulfill({ contentType: "text/html", body: "<title>Store</title>" }),
			);
		await page.goto("/en/design/standard-design-1");
		const tab = page.context().waitForEvent("page");
		await page.getByRole("main").getByRole("link", { name: "Printables" }).click();
		const store = await tab;
		await expect(store).toHaveURL("https://example.com/printables/item");
		await expect(store).toHaveTitle("Store");
		await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
	});

	for (const key of [null, "Enter"] as const) {
		test(`a description's link to another site opens in a new tab (${key ?? "click"})`, async ({
			page,
		}) => {
			await page
				.context()
				.route("https://example.com/**", (route) =>
					route.fulfill({ contentType: "text/html", body: "<title>Elsewhere</title>" }),
				);
			await page.goto("/en/design/standard-design-1");
			await hydrated(page);
			// Its name tells screen readers what the icon shows.
			const link = page.getByRole("main").getByRole("link", { name: "link (opens in a new tab)" });
			const tab = page.context().waitForEvent("page");
			if (key) {
				await link.focus();
				await page.keyboard.press(key);
			} else {
				await link.click();
			}
			const elsewhere = await tab;
			await expect(elsewhere).toHaveURL("https://example.com/");
			await expect(elsewhere).toHaveTitle("Elsewhere");
			await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
		});
	}

	test("next and previous buttons move the gallery and wrap around", async ({ page }) => {
		test.skip(isMobile(page), "touch screens swipe instead");
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("region", { name: /Standard design 1/ }).hover();
		await page.getByRole("button", { name: "Next item" }).click();
		await expect(status(page)).toHaveText("Image 2 of 4");
		await expect(page.getByRole("group", { name: "2 of 4" }).first()).toBeInViewport();
		await page.getByRole("button", { name: "Previous item" }).click();
		await expect(status(page)).toHaveText("Image 1 of 4");
		await page.getByRole("button", { name: "Previous item" }).click();
		await expect(status(page)).toHaveText("Image 4 of 4");
		await expect(thumbnails(page).getByRole("button", { name: "Show image 4" })).toHaveAttribute(
			"aria-current",
			"true",
		);
	});

	test("the arrows fade out while the mouse rests and return when it moves", async ({ page }) => {
		test.skip(isMobile(page), "touch screens have no arrows");
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		const next = page.getByRole("button", { name: "Next item" });
		const gallery = page.getByRole("region", { name: /Standard design 1/ });
		await gallery.hover();
		await expect(next).toHaveCSS("opacity", "1");
		await expect(next).toHaveCSS("opacity", "0", { timeout: 5000 });
		await gallery.hover({ position: { x: 40, y: 40 } });
		await expect(next).toHaveCSS("opacity", "1");
		await next.click();
		await expect(status(page)).toHaveText("Image 2 of 4");
	});

	test("touch screens get no arrows", async ({ page }) => {
		test.skip(!isMobile(page), "touch");
		await page.goto("/en/design/standard-design-1");
		await expect(page.getByRole("button", { name: "Next item" })).toBeHidden();
	});

	test("a thumbnail shows its image", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await thumbnails(page).getByRole("button", { name: "Show image 3" }).click();
		await expect(status(page)).toHaveText("Image 3 of 4");
		await expect(page.getByRole("group", { name: "3 of 4" }).first()).toBeInViewport();
	});

	test("thumbnail buttons scroll a long row of thumbnails and wrap around", async ({ page }) => {
		test.skip(isMobile(page), "touch screens swipe instead");
		await page.goto("/en/design/standard-design-5");
		await hydrated(page);
		const row = thumbnails(page).getByRole("list");
		const scrollLeft = () => row.evaluate((element) => element.scrollLeft);
		await thumbnails(page).hover();
		await page.getByRole("button", { name: "Next thumbnails" }).click();
		await expect.poll(scrollLeft).toBeGreaterThan(0);
		await page.getByRole("button", { name: "Previous thumbnails" }).click();
		await expect.poll(scrollLeft).toBe(0);
		// From the start, previous wraps to the end, where the last thumbnail can be clicked.
		await page.getByRole("button", { name: "Previous thumbnails" }).click();
		const last = thumbnails(page).getByRole("button", { name: "Show image 14" });
		await expect(last).toBeInViewport({ ratio: 1 });
		await last.click();
		await expect(status(page)).toHaveText("Image 14 of 14");
	});

	test("thumbnail buttons work with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "touch screens have no buttons");
		await page.goto("/en/design/standard-design-5");
		await hydrated(page);
		const row = thumbnails(page).getByRole("list");
		const scrollLeft = () => row.evaluate((element) => element.scrollLeft);
		const max = await row.evaluate((element) => element.scrollWidth - element.clientWidth);
		// An idle button still shows once focused; from the start, previous wraps to the end.
		await page.getByRole("button", { name: "Previous thumbnails" }).focus();
		await page.keyboard.press("Enter");
		await expect.poll(scrollLeft).toBeGreaterThanOrEqual(max - 1);
		await page.keyboard.press("Tab");
		await expect(page.getByRole("button", { name: "Next thumbnails" })).toBeFocused();
		await page.keyboard.press("Enter");
		await expect.poll(scrollLeft).toBe(0);
	});

	test("the thumbnails follow the gallery to an image out of view", async ({ page }) => {
		await page.goto("/en/design/standard-design-5");
		await hydrated(page);
		await page.getByRole("group", { name: "Gallery items", exact: true }).first().focus();
		for (let index = 2; index <= 14; index++) {
			await page.keyboard.press("ArrowRight");
			await expect(status(page)).toHaveText(`Image ${index} of 14`);
		}
		await expect(thumbnails(page).getByRole("button", { name: "Show image 14" })).toBeInViewport({
			ratio: 1,
		});
	});

	test("a long row of thumbnails never widens the page", async ({ page }) => {
		await page.goto("/en/design/standard-design-5");
		await hydrated(page);
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		);
		expect(overflow).toBe(0);
	});

	test("the gallery scrolls with the keyboard", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		await page.getByRole("group", { name: "Gallery items", exact: true }).first().focus();
		await page.keyboard.press("ArrowRight");
		await expect(status(page)).toHaveText("Image 2 of 4");
	});

	test("the gallery swipes on touch screens", async ({ page }) => {
		test.skip(!isMobile(page), "touch");
		await page.goto("/en/design/standard-design-1");
		await swipeLeft(page, page.getByRole("group", { name: "Gallery items", exact: true }).first());
		await expect(status(page)).toHaveText("Image 2 of 4");
	});

	test("an image opens in the lightbox, which browses and closes with the mouse", async ({
		page,
	}) => {
		test.skip(isMobile(page), "touch screens swipe instead");
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("button", { name: "Open image 1 full size" }).click();
		const dialog = page.getByRole("dialog", { name: "[en] Standard design 1" });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText("1 / 4")).toBeVisible();
		await dialog.getByRole("button", { name: "Next item" }).click();
		await expect(dialog.getByText("2 / 4")).toBeVisible();
		await expect(dialog.getByRole("group", { name: "2 of 4" })).toBeInViewport();
		// The page behind doesn't scroll: no scrollbar beside the lightbox.
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
			"hidden",
		);
		await dialog.getByRole("button", { name: "Close" }).click();
		await expect(dialog).toBeHidden();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
			"visible",
		);
		// The carousel shows the image the visitor ended on, and focus returns to it.
		await expect(page.getByRole("group", { name: "2 of 4" }).first()).toBeInViewport();
		await expect(page.getByRole("button", { name: "Open image 2 full size" })).toBeFocused();
	});

	test("the lightbox swipes and closes on touch screens", async ({ page }) => {
		test.skip(!isMobile(page), "touch");
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("button", { name: "Open image 1 full size" }).tap();
		const dialog = page.getByRole("dialog", { name: "[en] Standard design 1" });
		await expect(dialog.getByText("1 / 4")).toBeVisible();
		await swipeLeft(page, dialog.getByRole("group", { name: "Gallery items", exact: true }));
		await expect(dialog.getByText("2 / 4")).toBeVisible();
		await dialog.getByRole("button", { name: "Close" }).tap();
		await expect(dialog).toBeHidden();
		await expect(page.getByRole("group", { name: "2 of 4" }).first()).toBeInViewport();
	});

	test("the lightbox opens, browses and closes with the keyboard", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("button", { name: "Open image 1 full size" }).focus();
		await page.keyboard.press("Enter");
		const dialog = page.getByRole("dialog", { name: "[en] Standard design 1" });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
		await page.keyboard.press("ArrowRight");
		await page.keyboard.press("ArrowRight");
		await expect(dialog.getByText("3 / 4")).toBeVisible();
		await page.keyboard.press("ArrowLeft");
		await expect(dialog.getByText("2 / 4")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await expect(page.getByRole("button", { name: "Open image 2 full size" })).toBeFocused();
	});
});

test.describe("standard design video", () => {
	test("clicking play loads the player above the description", async ({ page }) => {
		await page.route("https://www.youtube-nocookie.com/**", (route) =>
			route.fulfill({ contentType: "text/html", body: "<p>Player</p>" }),
		);
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("link", { name: "Play video: [en] Design video caption" }).click();
		const player = page.locator('iframe[title="[en] Design video caption"]');
		await expect(player).toBeFocused();
		await expect(page).toHaveURL(/\/en\/design\/standard-design-1$/);
		await expect(player.contentFrame().getByText("Player")).toBeVisible();
	});

	test("play works with the keyboard", async ({ page }) => {
		await page.route("https://www.youtube-nocookie.com/**", (route) =>
			route.fulfill({ contentType: "text/html", body: "<p>Player</p>" }),
		);
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("link", { name: "Play video: [en] Design video caption" }).focus();
		await page.keyboard.press("Enter");
		await expect(page.locator('iframe[title="[en] Design video caption"]')).toBeFocused();
	});

	test("a vertical video plays in a centred 9:16 player that fits the screen", async ({ page }) => {
		await page.route("https://www.youtube-nocookie.com/**", (route) =>
			route.fulfill({ contentType: "text/html", body: "<p>Player</p>" }),
		);
		await page.goto("/cs/design/standard-design-2");
		await hydrated(page);
		await page.getByRole("link", { name: "Přehrát video: [cs] Vertical video caption" }).click();
		const player = page.locator('iframe[title="[cs] Vertical video caption"]');
		await expect(player).toHaveAttribute(
			"src",
			"https://www.youtube-nocookie.com/embed/mOFw8Q8zpjs?autoplay=1&rel=0",
		);
		await expect(player).toBeFocused();
		await expect(player.contentFrame().getByText("Player")).toBeVisible();
		const box = await player.boundingBox();
		expect(box && Math.round((box.width / box.height) * 16)).toBe(9);
		// 40rem tall, or 80% of a shorter screen; centred in the page.
		const limit = Math.min(640, (page.viewportSize()?.height ?? 0) * 0.8);
		expect(Math.abs((box?.height ?? 0) - limit)).toBeLessThan(2);
		const pageWidth = await page.evaluate(() => document.documentElement.clientWidth);
		expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) / 2 - pageWidth / 2)).toBeLessThan(2);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
			page.viewportSize()?.width,
		);
	});
});

test.describe("uploaded design video", () => {
	// Nothing serves the file: the test is about the button, and the shape reserved before the
	// file loads (from the size the CMS read from it), which is what keeps the page from jumping.
	const fakeFile = (page: Page) =>
		page.route("https://media.example/**", (route) => route.fulfill({ status: 404 }));

	test("starts as a portrait player with a play button over it", async ({ page }) => {
		await fakeFile(page);
		await page.goto("/en/design/standard-design-4");
		await hydrated(page);
		const play = page.getByRole("button", { name: "Play video: [en] Uploaded video caption" });
		await expect(play).toBeVisible();
		const video = page.locator("video");
		await expect(video).not.toHaveAttribute("controls");
		const box = await video.boundingBox();
		expect(box && Math.round((box.width / box.height) * 16)).toBe(9);
	});

	test("clicking play hands over to the video's own controls", async ({ page }) => {
		await fakeFile(page);
		await page.goto("/en/design/standard-design-4");
		await hydrated(page);
		await page.getByRole("button", { name: "Play video: [en] Uploaded video caption" }).click();
		const video = page.locator("video");
		await expect(video).toHaveAttribute("controls");
		await expect(video).toBeFocused();
		await expect(page.getByRole("button", { name: /^Play video/ })).toHaveCount(0);
	});

	test("play works with the keyboard", async ({ page }) => {
		await fakeFile(page);
		await page.goto("/cs/design/standard-design-4");
		await hydrated(page);
		await page.getByRole("button", { name: "Přehrát video: [cs] Uploaded video caption" }).focus();
		await page.keyboard.press("Enter");
		await expect(page.locator("video")).toHaveAttribute("controls");
		await expect(page.locator("video")).toBeFocused();
	});

	test.describe("without JavaScript", () => {
		test.use({ javaScriptEnabled: false });

		test("the video has its own controls from the start", async ({ page }) => {
			await fakeFile(page);
			await page.goto("/en/design/standard-design-4");
			await expect(page.locator("video")).toHaveAttribute("controls");
			await expect(page.getByRole("button", { name: /^Play video/ })).toHaveCount(0);
		});
	});
});

test.describe("halo design page", () => {
	const fakeStore = (page: Page) =>
		// The whole context: store links open in a new tab.
		page
			.context()
			.route("https://example.com/**", (route) =>
				route.fulfill({ contentType: "text/html", body: "<title>Store</title>" }),
			);
	// The player is answered locally, so tests never reach YouTube.
	const fakePlayer = (page: Page) =>
		page.route("https://www.youtube-nocookie.com/**", (route) =>
			route.fulfill({ contentType: "text/html", body: "<p>Player</p>" }),
		);

	test("the hero's call to action opens its link", async ({ page }) => {
		await fakeStore(page);
		await page.goto("/en/design/halo-design");
		await page.getByRole("link", { name: "[en] Hero action" }).click();
		await expect(page).toHaveURL("https://example.com/store/item");
		await expect(page).toHaveTitle("Store");
	});

	/** The block or content an anchor leads to is in view, clear of the sticky header. */
	const expectClearOfHeader = async (page: Page, target: Locator) => {
		await expect
			.poll(async () => {
				const header = await page.getByRole("banner").boundingBox();
				const box = await target.boundingBox();
				const viewport = page.viewportSize()?.height ?? 0;
				if (!header || !box) return false;
				return box.y >= header.y + header.height && box.y < viewport;
			})
			.toBe(true);
	};

	for (const width of [1280, 1024, 375]) {
		test(`a button leads to the standard content on the page at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/en/design/item-29");
			await page.getByRole("link", { name: "[en] To details" }).click();
			await expect(page).toHaveURL(/\/en\/design\/item-29#details$/);
			const title = page.getByRole("heading", { level: 2, name: "[en] Item 29" });
			await expectClearOfHeader(page, title);
		});
	}

	test("a button leads to the standard content with the keyboard", async ({ page }) => {
		await page.goto("/en/design/item-29");
		await page.getByRole("link", { name: "[en] To details" }).focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/#details$/);
		await expectClearOfHeader(page, page.getByRole("heading", { level: 2, name: "[en] Item 29" }));
	});

	/** Clicks the button and counts the scroll positions the page passes on the way to the details. */
	const scrollPositions = async (page: Page) => {
		await page.goto("/en/design/item-29");
		await hydrated(page);
		const recording = page.evaluate(
			() =>
				new Promise<number[]>((resolve) => {
					const positions: number[] = [];
					const start = performance.now();
					const frame = () => {
						positions.push(Math.round(scrollY));
						if (performance.now() - start < 1500) requestAnimationFrame(frame);
						else resolve(positions);
					};
					requestAnimationFrame(frame);
				}),
		);
		await page.getByRole("link", { name: "[en] To details" }).click();
		// Positions between the top and where it stops.
		return new Set(await recording).size - 2;
	};

	test("a button scrolls to the standard content smoothly", async ({ page }) => {
		// Several positions on the way, not a jump from the top to the end.
		expect(await scrollPositions(page)).toBeGreaterThan(5);
		await expectClearOfHeader(page, page.getByRole("heading", { level: 2, name: "[en] Item 29" }));
	});

	test("with reduced motion a button jumps to the standard content", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		// At most one, should the layout settle as it jumps.
		expect(await scrollPositions(page)).toBeLessThanOrEqual(1);
		await expectClearOfHeader(page, page.getByRole("heading", { level: 2, name: "[en] Item 29" }));
	});

	test("a link with a block's anchor opens the page at that block", async ({ page }) => {
		await page.goto("/en/design/item-29#photo");
		await expectClearOfHeader(page, page.getByRole("img", { name: "Placeholder image-contained" }));
	});

	test("a link with a step's anchor opens the page at that step", async ({ page }) => {
		await page.goto("/en/design/halo-design#last-step");
		await expectClearOfHeader(page, page.getByRole("heading", { name: /\[en\] Step 3$/ }));
	});

	test("a store that is coming soon can't be opened", async ({ page }) => {
		await page.goto("/en/design/item-29");
		const soon = page.getByRole("button", { name: "Coming soon", exact: true });
		await soon.click({ force: true });
		await expect(page).toHaveURL(/\/en\/design\/item-29$/);
		expect(page.context().pages()).toHaveLength(1);
	});

	test("a Store CTA button opens the store in a new tab", async ({ page }) => {
		await fakeStore(page);
		await page.goto("/en/design/halo-design");
		const tab = page.context().waitForEvent("page");
		await page
			.getByRole("region", { name: "[en] Get it" })
			.getByRole("link", { name: "Printables" })
			.click();
		const store = await tab;
		await expect(store).toHaveURL("https://example.com/printables/item");
		await expect(store).toHaveTitle("Store");
	});

	test("clicking play loads the video player in place", async ({ page }) => {
		await fakePlayer(page);
		await page.goto("/en/design/halo-design");
		await hydrated(page);
		await page.getByRole("link", { name: "Play video: [en] Video" }).click();
		const player = page.locator('iframe[title="[en] Video"]');
		await expect(player).toHaveAttribute(
			"src",
			"https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0",
		);
		await expect(player).toBeFocused();
		await expect(page).toHaveURL(/\/en\/design\/halo-design$/);
		await expect(player.contentFrame().getByText("Player")).toBeVisible();
	});

	test("play works with the keyboard", async ({ page }) => {
		await fakePlayer(page);
		await page.goto("/en/design/halo-design");
		await hydrated(page);
		await page.getByRole("link", { name: "Play video: [en] Video" }).focus();
		await page.keyboard.press("Enter");
		await expect(page.locator('iframe[title="[en] Video"]')).toBeFocused();
		await expect(page).toHaveURL(/\/en\/design\/halo-design$/);
	});

	test("a media + text image opens alone in the lightbox", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		const block = page.getByRole("region", { name: "[en] Media + text" });
		await block.getByRole("button", { name: "Open image full size" }).click();
		const dialog = page.getByRole("dialog", { name: "[en] Media + text" });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("img")).toHaveAttribute("alt", "Placeholder media-text");
		// One image: nothing to browse.
		await expect(dialog.getByRole("button", { name: "Next item" })).toHaveCount(0);
		await dialog.getByRole("button", { name: "Close" }).click();
		await expect(dialog).toBeHidden();
		await expect(block.getByRole("button", { name: "Open image full size" })).toBeFocused();
	});

	test("a hero image beside the text opens in the lightbox, by mouse and keyboard", async ({
		page,
	}) => {
		await page.goto("/en/design/halo-design");
		const hero = page.getByRole("button", { name: "Open image full size" }).first();
		await hero.click();
		const lightbox = page.getByRole("dialog", { name: "[en] Hero heading" });
		await expect(lightbox.getByRole("img")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(lightbox).toBeHidden();
		await expect(hero).toBeFocused();

		await hero.focus();
		await page.keyboard.press("Enter");
		await expect(lightbox).toBeVisible();
		await lightbox.getByRole("button", { name: "Close" }).click();
		await expect(hero).toBeFocused();
	});

	test("an image block stands alone and doesn't open", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		const block = page.locator("#image");
		await block.getByRole("img").click();
		await expect(block.getByRole("button")).toHaveCount(0);
		await expect(page.getByRole("dialog")).toHaveCount(0);
	});

	test("a step's image opens the lightbox there, which browses the steps", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		const steps = page.getByRole("region", { name: "[en] Steps" });
		await steps.getByRole("button", { name: "Open image 2 full size" }).click();
		const lightbox = page.getByRole("dialog", { name: "[en] Steps" });
		await expect(lightbox.getByText("2 / 3")).toBeVisible();
		await page.keyboard.press("ArrowRight");
		await expect(lightbox.getByText("3 / 3")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(steps.getByRole("button", { name: "Open image 3 full size" })).toBeFocused();
	});

	test("the gallery row's arrows scroll it a file at a time and wrap around", async ({ page }) => {
		test.skip(isMobile(page), "touch screens swipe instead");
		await page.goto("/en/design/halo-design");
		await hydrated(page);
		const gallery = page.getByRole("region", { name: "[en] Gallery", exact: true });
		const track = gallery.getByRole("list");
		const scroll = () => track.evaluate((list) => Math.round(list.scrollLeft));
		const end = await track.evaluate((list) => list.scrollWidth - list.clientWidth);
		expect(end).toBeGreaterThan(0);
		await gallery.hover();
		// The second file is further along than the row can scroll, so it stops at the end.
		await gallery.getByRole("button", { name: "Next item" }).click();
		await expect.poll(scroll).toBe(end);
		await gallery.getByRole("button", { name: "Next item" }).click();
		await expect.poll(scroll).toBe(0);
		await gallery.getByRole("button", { name: "Previous item" }).click();
		await expect.poll(scroll).toBe(end);
	});

	test("an image grows into the lightbox and shrinks back to its place", async ({ page }) => {
		test.skip(isMobile(page), "touch screens tap instead");
		// Count the view transitions the lightbox starts.
		await page.addInitScript(() => {
			const start = document.startViewTransition?.bind(document);
			if (!start) return;
			(window as unknown as { morphs: number }).morphs = 0;
			document.startViewTransition = ((update: () => void) => {
				(window as unknown as { morphs: number }).morphs += 1;
				return start(update);
			}) as typeof document.startViewTransition;
		});
		const morphs = () => page.evaluate(() => (window as unknown as { morphs: number }).morphs);
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("button", { name: "Open image 2 full size" }).click();
		const dialog = page.getByRole("dialog", { name: "[en] Standard design 1" });
		await expect(dialog.getByText("2 / 4")).toBeVisible();
		expect(await morphs()).toBe(1);
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		expect(await morphs()).toBe(2);
		await expect(page.getByRole("button", { name: "Open image 2 full size" })).toBeFocused();
	});

	test("with reduced motion the lightbox opens and closes at once", async ({ page }) => {
		test.skip(isMobile(page), "touch screens tap instead");
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/en/design/standard-design-1");
		await hydrated(page);
		await page.getByRole("button", { name: "Open image 1 full size" }).click();
		const dialog = page.getByRole("dialog", { name: "[en] Standard design 1" });
		await expect(dialog.getByText("1 / 4")).toBeVisible();
		await dialog.getByRole("button", { name: "Close" }).click();
		await expect(dialog).toBeHidden();
		await expect(page.getByRole("button", { name: "Open image 1 full size" })).toBeFocused();
	});

	test("a gallery tile opens the lightbox there, which browses the gallery", async ({ page }) => {
		test.skip(isMobile(page), "touch screens swipe instead");
		await page.goto("/en/design/halo-design");
		const gallery = page.getByRole("region", { name: "[en] Gallery", exact: true });
		await gallery.getByRole("button", { name: "Open image 2 full size" }).click();
		const dialog = page.getByRole("dialog", { name: "[en] Gallery" });
		await expect(dialog.getByText("2 / 3")).toBeVisible();
		await dialog.getByRole("button", { name: "Next item" }).click();
		await expect(dialog.getByText("3 / 3")).toBeVisible();
		await expect(dialog.getByRole("group", { name: "3 of 3" })).toBeInViewport();
		await dialog.getByRole("button", { name: "Close" }).click();
		await expect(dialog).toBeHidden();
		// Focus goes to the tile of the image the visitor ended on.
		await expect(gallery.getByRole("button", { name: "Open image 3 full size" })).toBeFocused();
	});

	test("a gallery tile opens and browses the lightbox with the keyboard", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		const gallery = page.getByRole("region", { name: "[en] Gallery", exact: true });
		await gallery.getByRole("button", { name: "Open image 1 full size" }).focus();
		await page.keyboard.press("Enter");
		const dialog = page.getByRole("dialog", { name: "[en] Gallery" });
		await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
		await page.keyboard.press("ArrowRight");
		await expect(dialog.getByText("2 / 3")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await expect(gallery.getByRole("button", { name: "Open image 2 full size" })).toBeFocused();
	});

	test("a gallery tile opens the lightbox with a tap", async ({ page }) => {
		test.skip(!isMobile(page), "touch");
		await page.goto("/en/design/halo-design");
		const gallery = page.getByRole("region", { name: "[en] Gallery", exact: true });
		await gallery.getByRole("button", { name: "Open image 3 full size" }).tap();
		const dialog = page.getByRole("dialog", { name: "[en] Gallery" });
		await expect(dialog.getByText("3 / 3")).toBeVisible();
		await dialog.getByRole("button", { name: "Close" }).tap();
		await expect(dialog).toBeHidden();
	});

	test.describe("without JavaScript", () => {
		test.use({ javaScriptEnabled: false });

		test("play opens the video's own page", async ({ page }) => {
			await page.route("https://www.youtube.com/**", (route) =>
				route.fulfill({ contentType: "text/html", body: "<title>YouTube</title>" }),
			);
			await page.goto("/en/design/halo-design");
			await page.getByRole("link", { name: "Play video: [en] Video" }).click();
			await expect(page).toHaveURL("https://www.youtube.com/watch?v=aqz-KE-bpKQ");
			await expect(page).toHaveTitle("YouTube");
		});
	});
});

test.describe("design tabs", () => {
	const url = "/en/design/tabbed-design";
	/** Below `md` the tabs are an accordion. */
	const narrow = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;
	/** A tab of the row from `md` up, else a section's button. */
	const tab = (page: Page, name: string) =>
		page.getByRole(narrow(page) ? "button" : "tab", { name: `[en] ${name}` });
	/** Whether a tab is the open one: selected in the row, expanded in the accordion. */
	const expectOpen = (page: Page, name: string, open: boolean) =>
		expect(tab(page, name)).toHaveAttribute(
			narrow(page) ? "aria-expanded" : "aria-selected",
			String(open),
		);
	/** The panel a tab's button opens. */
	const panel = async (page: Page, name: string) =>
		page.locator(`[id="${await tab(page, name).getAttribute("aria-controls")}"]`);
	const activate = async (page: Page, name: string) => {
		if (narrow(page)) await tab(page, name).tap();
		else await tab(page, name).click();
	};

	/** The element is in view, clear of the sticky header. */
	const expectClearOfHeader = async (page: Page, target: Locator) => {
		await expect
			.poll(async () => {
				const header = await page.getByRole("banner").boundingBox();
				const box = await target.boundingBox();
				const viewport = page.viewportSize()?.height ?? 0;
				if (!header || !box) return false;
				return box.y >= header.y + header.height - 1 && box.y < viewport;
			})
			.toBe(true);
	};

	test("a tab opens its blocks, closes the others and goes into the address", async ({ page }) => {
		await page.goto(url);
		await hydrated(page);
		await expect(await panel(page, "Features")).toBeVisible();
		await expect(await panel(page, "Bill of materials")).toBeHidden();
		await activate(page, "Bill of materials");
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design\?tab=bill-of-materials$/);
		await expect(page.getByRole("heading", { name: "[en] Parts" })).toBeVisible();
		await expect(await panel(page, "Features")).toBeHidden();
		await expectOpen(page, "Bill of materials", true);
		await expectOpen(page, "Features", false);
		// Its heading stays in view as the section above it closes.
		await expectClearOfHeader(page, tab(page, "Bill of materials"));
		// The first tab needs no `?tab=`.
		await activate(page, "Features");
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design$/);
		await expect(await panel(page, "Features")).toBeVisible();
	});

	/** The element sticks right under the header (to a pixel). */
	const expectStuck = async (page: Page, target: Locator) => {
		await expect
			.poll(async () => {
				const header = await page.getByRole("banner").boundingBox();
				const box = await target.boundingBox();
				return !!header && !!box && Math.abs(box.y - (header.y + header.height)) <= 1;
			})
			.toBe(true);
	};

	/** Scrolls to the end of a tab's open panel, far down its content. */
	const scrollToEnd = async (page: Page, name: string) => {
		await (await panel(page, name)).evaluate((element) =>
			window.scrollTo({
				top: element.getBoundingClientRect().bottom + window.scrollY - window.innerHeight,
				behavior: "instant",
			}),
		);
	};

	test("the row of tabs stays at the top, and a tab opened there starts at its beginning", async ({
		page,
	}) => {
		test.skip(narrow(page), "a row of tabs");
		// A short screen, so the tab is taller than it.
		await page.setViewportSize({ width: 1280, height: 320 });
		await page.goto(`${url}?tab=build-guide`);
		await hydrated(page);
		await scrollToEnd(page, "Build guide");
		await expectStuck(page, tab(page, "Features"));
		await tab(page, "Features").click();
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design$/);
		// The row stays in view (at the top, unless the page ends first), the new tab's content
		// starting right under it.
		await expectClearOfHeader(page, tab(page, "Features"));
		const row = await tab(page, "Features").boundingBox();
		const content = await (await panel(page, "Features")).boundingBox();
		expect(Math.round(content?.y ?? 0)).toBe(Math.round((row?.y ?? 0) + (row?.height ?? 0)));
	});

	test("an open section's heading stays at the top, and closes back in place", async ({ page }) => {
		test.skip(!narrow(page), "an accordion");
		// A short screen, so the section is taller than it.
		await page.setViewportSize({ width: page.viewportSize()?.width ?? 375, height: 360 });
		await page.goto(`${url}?tab=build-guide`);
		await hydrated(page);
		await scrollToEnd(page, "Build guide");
		await expectStuck(page, tab(page, "Build guide"));
		await tab(page, "Build guide").tap();
		await expectOpen(page, "Build guide", false);
		// It stays in view (at the top, unless the page ends first), the next section's heading under it.
		await expectClearOfHeader(page, tab(page, "Build guide"));
		await expect(tab(page, "Resources")).toBeInViewport();
	});

	test("switching tabs loads nothing from the server", async ({ page }) => {
		await page.goto(url);
		await hydrated(page);
		const requests: string[] = [];
		page.on("request", (request) => {
			if (request.resourceType() === "fetch") requests.push(request.url());
		});
		await activate(page, "Bill of materials");
		await expect(page).toHaveURL(/\?tab=bill-of-materials$/);
		await activate(page, "Build guide");
		await expect(page).toHaveURL(/\?tab=build-guide$/);
		await page.waitForTimeout(500);
		expect(requests).toEqual([]);
	});

	test("the selected tab of a row stays open when clicked again", async ({ page }) => {
		test.skip(narrow(page), "a row of tabs");
		await page.goto(`${url}?tab=build-guide`);
		await hydrated(page);
		await tab(page, "Build guide").click();
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expectOpen(page, "Build guide", true);
		await expect(page).toHaveURL(/\?tab=build-guide$/);
	});

	test("a row too long for the screen scrolls a tab clicked under its fade into view", async ({
		page,
	}) => {
		test.skip(narrow(page), "a row of tabs");
		// At 768 px these labels don't fit: the row ends under a white fade.
		await page.setViewportSize({ width: 768, height: 800 });
		await page.goto(url);
		await hydrated(page);
		const last = tab(page, "Resources");
		const row = last.locator("..");
		const fades = row.locator("xpath=following-sibling::div");
		const [start, end] = [fades.first(), fades.last()];
		await expect(end).toHaveAttribute("data-visible");
		await expect(start).not.toHaveAttribute("data-visible");
		// Clicked where it shows, as a visitor would (Playwright would scroll it into view first), once
		// the page is scrolled down to the row.
		await row.evaluate((element) =>
			window.scrollBy({ top: element.getBoundingClientRect().top - 300, behavior: "instant" }),
		);
		const box = await last.boundingBox();
		await page.mouse.click((box?.x ?? 0) + 12, (box?.y ?? 0) + (box?.height ?? 0) / 2);
		await expect(page).toHaveURL(/\?tab=en-resources$/);
		await expect(await panel(page, "Resources")).toBeVisible();
		// The row scrolled to its end: the tab is all in view, and the fade moved to the start.
		await expect
			.poll(() =>
				Promise.all([last.boundingBox(), row.boundingBox()]).then(
					([tabBox, rowBox]) =>
						!!tabBox && !!rowBox && tabBox.x + tabBox.width <= rowBox.x + rowBox.width + 1,
				),
			)
			.toBe(true);
		await expect(start).toHaveAttribute("data-visible");
		await expect(end).not.toHaveAttribute("data-visible");
	});

	test("the open tab stays in view as the row of tabs gets narrower", async ({ page }) => {
		test.skip(narrow(page), "a row of tabs");
		// All four fit at 1024 px; at 768 px the last one would end under the fade.
		await page.setViewportSize({ width: 1024, height: 800 });
		await page.goto(`${url}?tab=en-resources`);
		await hydrated(page);
		const last = tab(page, "Resources");
		const row = last.locator("..");
		await page.setViewportSize({ width: 768, height: 800 });
		await expect
			.poll(() =>
				Promise.all([last.boundingBox(), row.boundingBox()]).then(
					([tabBox, rowBox]) =>
						!!tabBox && !!rowBox && tabBox.x + tabBox.width <= rowBox.x + rowBox.width + 1,
				),
			)
			.toBe(true);
	});

	test("an open section of the accordion closes when tapped again", async ({ page }) => {
		test.skip(!narrow(page), "an accordion");
		await page.goto(`${url}?tab=build-guide`);
		await hydrated(page);
		await tab(page, "Build guide").tap();
		await expect(await panel(page, "Build guide")).toBeHidden();
		await expectOpen(page, "Build guide", false);
		// No tab is open, so the address names none.
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design$/);
		for (const name of ["Features", "Bill of materials", "Resources"]) {
			await expect(await panel(page, name)).toBeHidden();
		}
		// Tapped again, it opens again.
		await tab(page, "Build guide").tap();
		await expect(await panel(page, "Build guide")).toBeVisible();
	});

	test("the row of tabs works with the arrow keys", async ({ page }) => {
		test.skip(narrow(page), "a row of tabs");
		await page.goto(url);
		await hydrated(page);
		// One keyboard stop for the row: the selected tab.
		await expect(tab(page, "Features")).toHaveAttribute("tabindex", "0");
		await expect(tab(page, "Bill of materials")).toHaveAttribute("tabindex", "-1");
		await tab(page, "Features").focus();
		// An arrow moves to the next tab and opens it.
		await page.keyboard.press("ArrowRight");
		await expect(tab(page, "Bill of materials")).toBeFocused();
		await expectOpen(page, "Bill of materials", true);
		await expect(await panel(page, "Bill of materials")).toBeVisible();
		await expect(await panel(page, "Features")).toBeHidden();
		await expect(page).toHaveURL(/\?tab=bill-of-materials$/);
		// End to the last tab, then round to the first; back again, and Home to the first.
		await page.keyboard.press("End");
		await expect(tab(page, "Resources")).toBeFocused();
		await expect(page).toHaveURL(/\?tab=en-resources$/);
		await page.keyboard.press("ArrowRight");
		await expect(tab(page, "Features")).toBeFocused();
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design$/);
		await page.keyboard.press("ArrowLeft");
		await expect(tab(page, "Resources")).toBeFocused();
		await expectOpen(page, "Resources", true);
		await page.keyboard.press("Home");
		await expect(tab(page, "Features")).toBeFocused();
		await expect(await panel(page, "Features")).toBeVisible();
		// Browser shortcuts stay the browser's: Shift+End switches no tab.
		await page.keyboard.press("Shift+End");
		await expect(tab(page, "Features")).toBeFocused();
		await expectOpen(page, "Features", true);
		// Tab leaves the row for the open panel, past the closed ones; Shift+Tab comes back to the
		// selected tab.
		await page.keyboard.press("Tab");
		await expect(await panel(page, "Features")).toBeFocused();
		await page.keyboard.press("Shift+Tab");
		await expect(tab(page, "Features")).toBeFocused();
		// From a later tab too: the closed panels before its own are no stops.
		await page.keyboard.press("ArrowRight");
		await page.keyboard.press("ArrowRight");
		await expect(tab(page, "Build guide")).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(await panel(page, "Build guide")).toBeFocused();
	});

	test("sections of the accordion open with the keyboard", async ({ page }) => {
		test.skip(!narrow(page), "an accordion");
		await page.goto(url);
		await hydrated(page);
		// Each section's button is followed by its panel: from an open one, Tab reaches its content first.
		await tab(page, "Bill of materials").focus();
		await page.keyboard.press("Shift+Tab");
		await expect(
			page.getByRole("link", { name: "link (opens in a new tab)", exact: true }),
		).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(tab(page, "Bill of materials")).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(await panel(page, "Bill of materials")).toBeVisible();
		await expect(await panel(page, "Features")).toBeHidden();
		await expect(page).toHaveURL(/\?tab=bill-of-materials$/);
		await tab(page, "Build guide").focus();
		await page.keyboard.press(" ");
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expect(page).toHaveURL(/\?tab=build-guide$/);
	});

	test("an address with a tab opens that tab", async ({ page }) => {
		await page.goto(`${url}?tab=build-guide`);
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expect(await panel(page, "Features")).toBeHidden();
		// An unknown one opens the first.
		await page.goto(`${url}?tab=nothing`);
		await expect(await panel(page, "Features")).toBeVisible();
	});

	test("a button leads to a block in a closed tab", async ({ page }) => {
		await page.goto(url);
		await hydrated(page);
		await page.getByRole("link", { name: "[en] To assembly" }).click();
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design\?tab=build-guide#assembly$/);
		await expectOpen(page, "Build guide", true);
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
		// Another tab drops the anchor, so a reload opens the tab chosen, not the anchor's.
		await activate(page, "Bill of materials");
		await expect(page).toHaveURL(/\/en\/design\/tabbed-design\?tab=bill-of-materials$/);
		await page.reload();
		await expect(await panel(page, "Bill of materials")).toBeVisible();
		await expect(await panel(page, "Build guide")).toBeHidden();
	});

	/** Clicks the button and counts the scroll positions the page passes on the way to the block. */
	const scrollPositions = async (page: Page) => {
		await page.goto(url);
		await hydrated(page);
		const recording = page.evaluate(
			() =>
				new Promise<number[]>((resolve) => {
					const positions: number[] = [];
					const start = performance.now();
					const frame = () => {
						positions.push(Math.round(scrollY));
						if (performance.now() - start < 1500) requestAnimationFrame(frame);
						else resolve(positions);
					};
					requestAnimationFrame(frame);
				}),
		);
		await page.getByRole("link", { name: "[en] To assembly" }).click();
		// Positions between the top and where it stops.
		return new Set(await recording).size - 2;
	};

	test("a button scrolls into a closed tab smoothly", async ({ page }) => {
		expect(await scrollPositions(page)).toBeGreaterThan(5);
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
	});

	test("with reduced motion a button jumps into a closed tab", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		expect(await scrollPositions(page)).toBeLessThanOrEqual(1);
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
	});

	test("the same button leads there again from another tab", async ({ page }) => {
		await page.goto(`${url}#assembly`);
		await hydrated(page);
		await activate(page, "Features");
		await expect(await panel(page, "Build guide")).toBeHidden();
		// The address already ends with #assembly: the browser sees no change of anchor.
		await page.getByRole("link", { name: "[en] To assembly" }).click();
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
	});

	test("a link in one tab leads to a block in another", async ({ page }) => {
		await page.goto(`${url}?tab=en-resources`);
		await hydrated(page);
		await page.getByRole("link", { name: "[en] Back to the assembly" }).click();
		await expect(page).toHaveURL(/\?tab=build-guide#assembly$/);
		await expect(await panel(page, "Resources")).toBeHidden();
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
	});

	for (const key of ["click", "Enter"] as const) {
		test(`a link in one tab leads to a step in another (${key})`, async ({ page }) => {
			await page.goto(`${url}?tab=en-resources`);
			await hydrated(page);
			const link = page.getByRole("link", { name: "[en] Back to the lid" });
			if (key === "click") await link.click();
			else {
				await link.focus();
				await page.keyboard.press("Enter");
			}
			await expect(page).toHaveURL(/\?tab=build-guide#fit-the-lid$/);
			await expect(await panel(page, "Resources")).toBeHidden();
			await expectClearOfHeader(page, page.getByRole("heading", { name: /\[en\] Step 2$/ }));
		});
	}

	test("an address with a step's anchor opens the tab it is in", async ({ page }) => {
		await page.goto(`${url}#fit-the-lid`);
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expectClearOfHeader(page, page.getByRole("heading", { name: /\[en\] Step 2$/ }));
	});

	test("an address with a block's anchor opens the tab it is in", async ({ page }) => {
		await page.goto(`${url}#assembly`);
		await expect(await panel(page, "Build guide")).toBeVisible();
		await expectClearOfHeader(page, page.getByRole("heading", { name: "[en] Assembly" }));
	});

	test("an address with a tab's anchor opens it", async ({ page }) => {
		await page.goto(`${url}#bill-of-materials`);
		await expect(await panel(page, "Bill of materials")).toBeVisible();
		await expectClearOfHeader(page, tab(page, "Bill of materials"));
	});
});

test.describe("block carousels", () => {
	const url = "/en/design/tabbed-design";
	const mobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

	test("a Media + text block's thumbnails, arrows and lightbox browse its files", async ({
		page,
	}) => {
		await page.goto(url);
		await hydrated(page);
		const carousel = page.getByRole("region", { name: "Gallery: [en] In detail" });
		// The first file once, though it was picked twice.
		await expect(carousel.getByRole("group", { name: /of 3$/ })).toHaveCount(3);
		await carousel.getByRole("button", { name: "Show image 3" }).click();
		await expect(carousel.getByRole("group", { name: "3 of 3" })).toBeInViewport();
		if (!mobile(page)) {
			await carousel.hover();
			await carousel.getByRole("button", { name: "Next item" }).click();
			await expect(carousel.getByRole("group", { name: "1 of 3" })).toBeInViewport();
		}
		await carousel.getByRole("button", { name: "Show image 2" }).click();
		await expect(carousel.getByRole("group", { name: "2 of 3" })).toBeInViewport();
		await carousel.getByRole("button", { name: "Open image 2 full size" }).click();
		const lightbox = page.getByRole("dialog", { name: "[en] In detail" });
		await expect(lightbox.getByText("2 / 3")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(lightbox).toBeHidden();
	});

	test("a step's thumbnails work with the keyboard, and its images open its own lightbox", async ({
		page,
	}) => {
		await page.goto(`${url}?tab=build-guide`);
		await hydrated(page);
		const carousel = page.getByRole("region", { name: "Gallery: [en] Step 1" });
		await carousel.getByRole("button", { name: "Show image 3" }).focus();
		await page.keyboard.press("Enter");
		await expect(carousel.getByRole("group", { name: "3 of 3" })).toBeInViewport();
		await carousel.getByRole("button", { name: "Open image 3 full size" }).click();
		const lightbox = page.getByRole("dialog", { name: "[en] Step 1" });
		await expect(lightbox.getByText("3 / 3")).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(lightbox).toBeHidden();
		// The step with one image opens the steps' lightbox, which has only that one.
		await page
			.getByRole("region", { name: "[en] Assembly", exact: true })
			.getByRole("listitem")
			.filter({ hasText: "[en] Step 2" })
			.getByRole("button", { name: "Open image 1 full size" })
			.click();
		const steps = page.getByRole("dialog", { name: "[en] Assembly" });
		await expect(steps.getByRole("img", { name: "Placeholder tabs-step-2" })).toBeVisible();
		await steps.getByRole("button", { name: "Close" }).click();
		await expect(steps).toBeHidden();
	});
});

test.describe("search", () => {
	const openSearch = async (page: Page, czech = false) => {
		await page
			.getByRole("banner")
			.getByRole("button", { name: czech ? "Hledat" : "Search", exact: true })
			.click();
		const dialog = page.getByRole("dialog", { name: czech ? "Hledat modely" : "Search designs" });
		await expect(dialog).toBeVisible();
		return dialog;
	};
	const field = (page: Page) => page.getByRole("combobox", { name: "Search designs" });

	test("a clicked suggestion opens its design", async ({ page }) => {
		await page.goto("/en/category/category-a");
		const dialog = await openSearch(page);
		await expect(field(page)).toBeFocused();
		await page.keyboard.type("stand");
		await dialog.getByRole("option", { name: "[en] Standard design 3" }).click();
		await expect(page).toHaveURL(/\/en\/design\/standard-design-3$/);
		await expect(h1(page)).toHaveText("[en] Standard design 3");
	});

	test("suggestions are found without diacritics", async ({ page }) => {
		await page.goto("/cs");
		const dialog = await openSearch(page, true);
		await page.keyboard.type("sroubky");
		await expect(dialog.getByRole("option")).toHaveText([
			/^\[cs\] Standard design [25]$/,
			/^\[cs\] Standard design [25]$/,
			"Zobrazit všechny výsledky (2)",
		]);
	});

	test("the keyboard opens search, picks a suggestion and opens it", async ({ page }) => {
		test.skip(isMobile(page), "desktop keyboard");
		await page.goto("/en");
		await page.getByRole("banner").getByRole("button", { name: "Search", exact: true }).focus();
		await page.keyboard.press("Enter");
		await expect(field(page)).toBeFocused();
		await page.keyboard.type("stand");
		await expect(page.getByRole("option").first()).toBeVisible();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("ArrowDown");
		await expect(field(page)).toHaveAttribute(
			"aria-activedescendant",
			(await page.getByRole("option", { name: "[en] Standard design 2" }).getAttribute("id")) ?? "",
		);
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/design\/standard-design-2$/);
		await expect(h1(page)).toHaveText("[en] Standard design 2");
	});

	test("Enter without a picked suggestion shows all results", async ({ page }) => {
		await page.goto("/en");
		await openSearch(page);
		await page.keyboard.type("item 1");
		await expect(page.getByRole("option").first()).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/search\?q=item\+1$/);
		await expect(h1(page)).toHaveText("Search");
		await expect(page.getByRole("main").getByRole("article").first()).toContainText("[en] Item 1");
	});

	test("the search button shows all results", async ({ page }) => {
		await page.goto("/en");
		const dialog = await openSearch(page);
		await page.keyboard.type("item");
		await dialog.getByRole("button", { name: "Search", exact: true }).click();
		await expect(page).toHaveURL(/\/en\/search\?q=item$/);
		await expect(page.getByText("30 designs match “item”")).toBeVisible();
	});

	test("“Show all results” opens the results page, by click and by keyboard", async ({ page }) => {
		await page.goto("/en");
		let dialog = await openSearch(page);
		await page.keyboard.type("item");
		await dialog.getByRole("option", { name: "Show all results (30)" }).click();
		await expect(page).toHaveURL(/\/en\/search\?q=item$/);
		await expect(page.getByText("30 designs match “item”")).toBeVisible();

		dialog = await openSearch(page);
		await page.keyboard.type("stand");
		await expect(dialog.getByRole("option").first()).toBeVisible();
		// Up from the field goes to the last option.
		await page.keyboard.press("ArrowUp");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/search\?q=stand$/);
		await expect(page.getByText("7 designs match “stand”")).toBeVisible();
	});

	test("Escape closes the suggestions, then clears the field, then closes search", async ({
		page,
	}) => {
		await page.goto("/en");
		const dialog = await openSearch(page);
		await page.keyboard.type("stand");
		const list = page.getByRole("listbox", { name: "Suggestions" });
		await expect(list).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(list).toBeHidden();
		await expect(field(page)).toHaveAttribute("aria-expanded", "false");
		await expect(dialog).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(field(page)).toHaveValue("");
		await expect(dialog).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await expect(
			page.getByRole("banner").getByRole("button", { name: "Search", exact: true }),
		).toBeFocused();
	});

	test("the close button closes search, and it opens empty again", async ({ page }) => {
		await page.goto("/en");
		const dialog = await openSearch(page);
		await page.keyboard.type("stand");
		await dialog.getByRole("button", { name: "Close search" }).click();
		await expect(dialog).toBeHidden();
		await openSearch(page);
		await expect(field(page)).toHaveValue("");
		await expect(page.getByRole("listbox", { name: "Suggestions" })).toBeHidden();
	});

	test("a click outside the panel closes search", async ({ page }) => {
		await page.goto("/en");
		const dialog = await openSearch(page);
		const box = await dialog.boundingBox();
		if (!box) throw new Error("dialog not laid out");
		await page.mouse.click(box.x + box.width / 2, box.y + box.height + 40);
		await expect(dialog).toBeHidden();
	});

	test("nothing found says so", async ({ page }) => {
		await page.goto("/en");
		const dialog = await openSearch(page);
		await page.keyboard.type("zzzz");
		await expect(dialog.getByRole("status")).toHaveText("No designs found");
		await expect(dialog.getByRole("option")).toHaveCount(0);
	});

	test("the results page's form searches again", async ({ page }) => {
		await page.goto("/en/search?q=item");
		const main = page.getByRole("main");
		await main.getByRole("combobox", { name: "Search designs" }).fill("halo");
		await main.getByRole("button", { name: "Search" }).click();
		await expect(page).toHaveURL(/\/en\/search\?q=halo$/);
		await expect(page.getByText("1 design matches “halo”")).toBeVisible();
	});

	test("a result opens its design", async ({ page }) => {
		await page.goto("/en/search?q=halo");
		await page.getByRole("main").getByRole("link", { name: "[en] Halo design" }).click();
		await expect(page).toHaveURL(/\/en\/design\/halo-design$/);
		await expect(h1(page)).toHaveText("[en] Halo design");
	});

	test("result pagination keeps the query", async ({ page }) => {
		await page.goto("/en/search?q=item");
		await page
			.getByRole("navigation", { name: "Pages" })
			.getByRole("link", { name: "Page 2" })
			.click();
		await expect(page).toHaveURL(/\/en\/search\?q=item&page=2$/);
		await expect(page.getByRole("main").getByRole("article")).toHaveCount(6);
	});
});

test.describe("search input rules", () => {
	const field = (page: Page) => page.getByRole("combobox", { name: "Search designs" });

	test("an empty search doesn't submit, by Enter or by the button", async ({ page }) => {
		await page.goto("/en");
		await page.getByRole("banner").getByRole("button", { name: "Search", exact: true }).click();
		const dialog = page.getByRole("dialog", { name: "Search designs" });
		await page.keyboard.type("   ");
		await page.keyboard.press("Enter");
		await dialog.getByRole("button", { name: "Search", exact: true }).click();
		await expect(page).toHaveURL(/\/en$/);
		await expect(dialog).toBeVisible();

		await page.goto("/en/search?q=item");
		const main = page.getByRole("main");
		await main.getByRole("combobox").fill("");
		await main.getByRole("button", { name: "Search", exact: true }).click();
		await main.getByRole("combobox").press("Enter");
		await expect(page).toHaveURL(/\/en\/search\?q=item$/);
	});

	test("suggestions start at three characters", async ({ page }) => {
		await page.goto("/en");
		await page.getByRole("banner").getByRole("button", { name: "Search", exact: true }).click();
		await page.keyboard.type("ha");
		// Past the debounce and a round trip: still nothing.
		await page.waitForTimeout(500);
		await expect(page.getByRole("option")).toHaveCount(0);
		await expect(field(page)).toHaveAttribute("aria-expanded", "false");
		await page.keyboard.type("l");
		await expect(page.getByRole("option", { name: "[en] Halo design" })).toBeVisible();
	});

	test("the results page suggests too: click and keyboard open a design", async ({ page }) => {
		await page.goto("/en/search?q=item");
		const main = page.getByRole("main");
		const input = main.getByRole("combobox", { name: "Search designs" });
		// The prefilled query isn't suggested again until the visitor edits it.
		await input.focus();
		await expect(input).toHaveAttribute("aria-expanded", "false");
		await input.fill("standard design 4");
		await main.getByRole("option", { name: "[en] Standard design 4" }).click();
		await expect(page).toHaveURL(/\/en\/design\/standard-design-4$/);
		await expect(h1(page)).toHaveText("[en] Standard design 4");

		await page.goto("/en/search?q=item");
		await input.fill("halo");
		await expect(main.getByRole("option").first()).toBeVisible();
		await input.press("ArrowDown");
		await input.press("Enter");
		await expect(page).toHaveURL(/\/en\/design\/halo-design$/);
	});
});

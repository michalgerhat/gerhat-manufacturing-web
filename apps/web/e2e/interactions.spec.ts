import { expect, type Page, test } from "@playwright/test";

/**
 * Every interactive element is activated the way visitors do it (mouse click, keyboard) and the
 * outcome is asserted: the URL and the page that loads. Seeing a link, or focusing it, does not
 * prove a click reaches it (header dropdown links once closed the menu on mouse-down).
 */

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test.describe("header", () => {
	test("site name goes home", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page.getByRole("banner").getByRole("link", { name: "Gerhat Manufacturing home" }).click();
		await expect(page).toHaveURL(/\/en$/);
		await expect(h1(page)).toHaveText("Gerhat Manufacturing");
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
		await nav.getByRole("button", { name: "[en] Category B", exact: true }).hover();
		await nav.getByRole("link", { name: "All in [en] Category B" }).click();
		await expect(page).toHaveURL(/\/en\/category\/category-b$/);
		await expect(h1(page)).toHaveText("[en] Category B");
	});

	test("a dropdown link navigates with the keyboard", async ({ page }) => {
		test.skip(isMobile(page), "desktop navigation");
		await page.goto("/en");
		const trigger = page
			.getByRole("navigation", { name: "Main navigation" })
			.getByRole("button", { name: "[en] Category A", exact: true });
		await trigger.focus();
		await page.keyboard.press("Enter");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/en\/category\/category-a1$/);
		await expect(h1(page)).toHaveText("[en] Category A1");
	});
});

test("a footer category link navigates", async ({ page }) => {
	await page.goto("/cs");
	await page.getByRole("contentinfo").getByRole("link", { name: "[cs] Category B" }).click();
	await expect(page).toHaveURL(/\/cs\/category\/category-b$/);
	await expect(h1(page)).toHaveText("[cs] Category B");
});

test.describe("category page", () => {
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
		await expect(page).toHaveURL(/\/en\/design\/standard-project-3$/);
	});
});

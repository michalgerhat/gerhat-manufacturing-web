import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

function collectErrors(page: Page) {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	return errors;
}

const cardTitles = (page: Page) =>
	page.getByRole("main").getByRole("article").getByRole("heading", { level: 2 }).allTextContents();

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

for (const locale of ["en", "cs"] as const) {
	test.describe(`search page in ${locale}`, () => {
		test("lists matching designs, is noindex and keeps the query in the field", async ({
			page,
		}) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}/search?q=standard+design+2`);
			expect(response?.status()).toBe(200);
			await expect(h1(page)).toHaveText(locale === "en" ? "Search" : "Hledání");
			await expect(page).toHaveTitle(
				`${locale === "en" ? "Search" : "Hledání"}: standard design 2 | Gerhat Manufacturing`,
			);
			await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
			await expect(page.getByRole("main").getByRole("searchbox")).toHaveValue("standard design 2");
			expect((await cardTitles(page))[0]).toBe(`[${locale}] Standard design 2`);
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}/search?q=item&page=2`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

test("Czech words are found without their diacritics", async ({ page }) => {
	await page.goto("/cs/search?q=sroubky");
	await expect(page.getByRole("main").getByText("Hledání „sroubky“: 2 modely")).toBeVisible();
	expect((await cardTitles(page)).toSorted()).toEqual([
		"[cs] Standard design 2",
		"[cs] Standard design 5",
	]);
});

test("no results say so and offer the categories", async ({ page }) => {
	await page.goto("/en/search?q=zzzz");
	await expect(page.getByText("Nothing matches “zzzz”.", { exact: false })).toBeVisible();
	await expect(
		page.getByRole("navigation", { name: "Browse the categories" }).getByRole("link").first(),
	).toHaveAttribute("href", "/en/category/category-a");
});

test("without a query the page asks for one", async ({ page }) => {
	await page.goto("/en/search");
	await expect(page).toHaveTitle("Search | Gerhat Manufacturing");
	await expect(page.getByText("Type a design's name, a material or a category.")).toBeVisible();
	await expect(page.getByRole("main").getByRole("article")).toHaveCount(0);
});

test("a page past the end redirects to the last page", async ({ page }) => {
	await page.goto("/en/search?q=item&page=9");
	await expect(page).toHaveURL(/\/en\/search\?q=item&page=2$/);
	expect(await cardTitles(page)).toHaveLength(6);
});

test("the language switch keeps the query", async ({ page }) => {
	await page.goto("/en/search?q=item");
	const isMobile = (page.viewportSize()?.width ?? 0) < 1024;
	if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
	await page.getByRole("link", { name: "Čeština" }).click();
	await expect(page).toHaveURL(/\/cs\/search\?q=item$/);
	await expect(page.getByText("Hledání „item“: 30 modelů")).toBeVisible();
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the header search icon leads to the search form, which submits", async ({ page }) => {
		await page.goto("/en/category/category-a");
		await page.getByRole("banner").getByRole("link", { name: "Search" }).click();
		await expect(page).toHaveURL(/\/en\/search$/);
		const field = page.getByRole("main").getByRole("searchbox", { name: "Search designs" });
		await field.fill("šroubky");
		await page.getByRole("main").getByRole("button", { name: "Search" }).click();
		await expect(page).toHaveURL(/\/en\/search\?q=%C5%A1roubky$/);
		// The English tag is "Screws"; the Czech name only matches on the Czech site.
		await expect(page.getByText("Nothing matches “šroubky”.", { exact: false })).toBeVisible();
	});

	test("Enter in the field submits the search", async ({ page }) => {
		await page.goto("/cs/search");
		await page.getByRole("main").getByRole("searchbox").fill("sroubky");
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/cs\/search\?q=sroubky$/);
		expect(await cardTitles(page)).toHaveLength(2);
	});
});

test("a query too short to search stays in the field", async ({ page }) => {
	await page.goto("/en/search?q=s");
	await expect(page.getByRole("main").getByRole("searchbox")).toHaveValue("s");
	await expect(page.getByText("Type a design's name, a material or a category.")).toBeVisible();
});

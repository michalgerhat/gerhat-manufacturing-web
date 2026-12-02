import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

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

for (const locale of ["en", "cs"] as const) {
	test.describe(`category page in ${locale}`, () => {
		test("renders the category with breadcrumbs, sub-categories and cards", async ({ page }) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}/category/category-a2`);
			expect(response?.status()).toBe(200);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Category A2`);
			await expect(page).toHaveTitle(`[${locale}] Category A2 | Gerhat Manufacturing`);

			const trail = page.getByRole("navigation", { name: /Breadcrumbs|Drobečková navigace/ });
			await expect(trail.getByRole("link")).toHaveText([
				locale === "en" ? "Home" : "Úvod",
				`[${locale}] Category A`,
				`[${locale}] Category A2`,
			]);
			await expect(trail.getByRole("link").last()).toHaveAttribute("aria-current", "page");

			await expect(
				page.getByRole("link", { name: `[${locale}] Category A2a`, exact: true }).last(),
			).toHaveAttribute("href", `/${locale}/category/category-a2a`);
			// A2 holds design 4 directly and design 3 through A2a; default order puts 3 first.
			expect(await cardTitles(page)).toEqual([
				`[${locale}] Standard design 3`,
				`[${locale}] Standard design 4`,
			]);
			await expect(
				page.getByRole("link", { name: `[${locale}] Standard design 3` }),
			).toHaveAttribute("href", `/${locale}/design/standard-design-3`);

			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}/category/category-d?page=2`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

test("a parent category lists its descendants' items once", async ({ page }) => {
	await page.goto("/en/category/category-a");
	await expect(page.getByText("6 designs")).toBeVisible();
	expect(await cardTitles(page)).toEqual([
		"[en] Halo design",
		"[en] Standard design 2",
		"[en] Standard design 1",
		"[en] Standard design 3",
		"[en] Standard design 4",
		"[en] Standard design 7 (not translated)",
	]);
});

test("untranslated items are left out and the count uses Czech plurals", async ({ page }) => {
	await page.goto("/cs/category/category-a");
	await expect(page.getByText("5 modelů")).toBeVisible();
	await page.goto("/cs/category/category-a2");
	await expect(page.getByText("2 modely")).toBeVisible();
});

const sortList = (page: Page) => page.getByRole("list", { name: "Sort by" });

test("the sort dropdown changes the order and the URL", async ({ page }) => {
	await page.goto("/en/category/category-d?page=2");
	const button = page.getByRole("button", { name: "Sort by Recommended" });
	await button.click();
	await expect(
		page.getByRole("button", { name: "Sort by Recommended", expanded: true }),
	).toBeVisible();
	await sortList(page).getByRole("link", { name: "Name (Z–A)" }).click();
	await expect(page).toHaveURL(/\/en\/category\/category-d\?sort=name-desc$/);
	expect((await cardTitles(page)).slice(0, 3)).toEqual([
		"[en] Item 30",
		"[en] Item 29",
		"[en] Item 28",
	]);
	await page.getByRole("button", { name: "Sort by Name (Z–A)" }).click();
	await sortList(page).getByRole("link", { name: "Recommended" }).click();
	await expect(page).toHaveURL(/\/en\/category\/category-d$/);
});

test("the sort dropdown works with the keyboard and closes on Escape", async ({ page }) => {
	await page.goto("/en/category/category-d");
	const button = page.getByRole("button", { name: "Sort by Recommended" });
	await button.focus();
	await page.keyboard.press("Enter");
	await expect(sortList(page)).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(sortList(page)).toBeHidden();
	await expect(
		page.getByRole("button", { name: "Sort by Recommended", expanded: false }),
	).toBeVisible();
	await expect(button).toBeFocused();
	await page.keyboard.press("Enter");
	// Tab moves from the button into its open list: Recommended, then Name (A–Z).
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/en\/category\/category-d\?sort=name-asc$/);
});

test("the sort dropdown closes on a click outside", async ({ page }) => {
	await page.goto("/en/category/category-d");
	await page.getByRole("button", { name: "Sort by Recommended" }).click();
	await expect(sortList(page)).toBeVisible();
	await page.getByRole("heading", { level: 1 }).click();
	await expect(sortList(page)).toBeHidden();
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the sort dropdown still works", async ({ page }) => {
		await page.goto("/en/category/category-d");
		await page.getByRole("button", { name: "Sort by Recommended" }).click();
		await sortList(page).getByRole("link", { name: "Name (A–Z)" }).click();
		await expect(page).toHaveURL(/\?sort=name-asc$/);
		expect((await cardTitles(page)).slice(0, 3)).toEqual([
			"[en] Item 1",
			"[en] Item 2",
			"[en] Item 3",
		]);
	});
});

test("pagination links keep the sort order", async ({ page }) => {
	await page.goto("/en/category/category-d?sort=name-asc");
	expect(await cardTitles(page)).toHaveLength(24);
	const pages = page.getByRole("navigation", { name: "Pages" });
	await pages.getByRole("link", { name: "Next" }).click();
	await expect(page).toHaveURL(/\?sort=name-asc&page=2$/);
	await expect(page).toHaveTitle(
		"[en] Category D with a longer name – page 2 | Gerhat Manufacturing",
	);
	expect(await cardTitles(page)).toEqual([
		"[en] Item 25",
		"[en] Item 26",
		"[en] Item 27",
		"[en] Item 28",
		"[en] Item 29",
		"[en] Item 30",
	]);
	await expect(pages.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
	await expect(pages.getByRole("link", { name: "Page 1" })).toHaveAttribute(
		"href",
		"/en/category/category-d?sort=name-asc",
	);
});

test("invalid sort and page values are ignored", async ({ page }) => {
	const response = await page.goto("/en/category/category-d?sort=bogus&page=abc");
	expect(response?.status()).toBe(200);
	await expect(page.getByRole("button", { name: "Sort by Recommended" })).toBeVisible();
	expect(await cardTitles(page)).toHaveLength(24);
});

test("a page past the end redirects to the last page", async ({ page }) => {
	// E.g. a language switch to a locale with fewer translated items, or a stale link.
	const response = await page.goto("/en/category/category-d?sort=name-asc&page=9");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveURL(/\/en\/category\/category-d\?sort=name-asc&page=2$/);
	expect(await cardTitles(page)).toHaveLength(6);
});

test("unknown and untranslated categories are 404", async ({ page }) => {
	expect((await page.goto("/en/category/nope"))?.status()).toBe(404);
	const response = await page.goto("/cs/category/category-b1");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stránka nenalezena");
});

test("the language switch skips a locale the category isn't translated to", async ({ page }) => {
	await page.goto("/en/category/category-b1");
	if (isMobile(page)) await page.getByRole("button", { name: "Menu" }).click();
	await expect(
		page.getByRole("link", { name: "Čeština" }).filter({ visible: true }),
	).toHaveAttribute("href", "/cs");
});

test("an empty category says so", async ({ page }) => {
	await page.goto("/en/category/category-c");
	await expect(page.getByText("There are no designs in this category yet.")).toBeVisible();
	await expect(page.getByRole("button", { name: /^Sort by/ })).toHaveCount(0);
});

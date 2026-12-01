import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home page renders without errors", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});

	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle("Gerhat Manufacturing");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gerhat Manufacturing");
	expect(errors).toEqual([]);
});

test("home page has no accessibility violations", async ({ page }) => {
	await page.goto("/");
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag22aa"])
		.analyze();
	expect(results.violations).toEqual([]);
});

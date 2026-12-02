import type { Page } from "@playwright/test";

/**
 * Opens the language dropdown the way a visitor does: on narrow screens through the menu drawer
 * first. The visible language links are then `page.getByRole("link", …).filter({ visible: true })`.
 */
export async function openLanguageSwitch(page: Page) {
	if ((page.viewportSize()?.width ?? 0) < 1024) {
		await page.getByRole("button", { name: "Menu" }).click();
	}
	await page
		.getByRole("button", { name: /^(Language|Jazyk): / })
		.filter({ visible: true })
		.click();
}

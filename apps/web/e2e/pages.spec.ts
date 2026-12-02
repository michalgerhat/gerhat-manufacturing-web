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

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(overflow).toBeLessThanOrEqual(0);
}

async function expectNoA11yViolations(page: Page) {
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
		.analyze();
	expect(results.violations).toEqual([]);
}

const cardTitles = (page: Page, region: string) =>
	page.getByRole("region", { name: region }).getByRole("heading", { level: 3 });

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 640;

const enLane = [
	"[en] Halo project",
	"[en] Standard project 7 (not translated)",
	"[en] Standard project 2",
	"[en] Standard project 1",
	"[en] Standard project 3",
	"[en] Standard project 4",
	"[en] Standard project 5",
];

test.describe("home page", () => {
	test("shows the hero, the project lanes and other blocks, then the categories", async ({
		page,
	}) => {
		const errors = collectErrors(page);
		await page.goto("/en");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("[en] Home hero heading");
		await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
		// Phones show the first four designs of a lane.
		await expect(cardTitles(page, "[en] Featured designs")).toHaveText(
			isMobile(page) ? enLane.slice(0, 4) : enLane,
		);
		await expect(cardTitles(page, "[en] New designs")).toHaveText([
			"[en] Standard project 6",
			"[en] Standard project 5",
		]);
		await expect(page.getByRole("heading", { name: "[en] Heading" })).toBeVisible();
		await expect(cardTitles(page, "Browse by category")).toHaveText([
			"[en] Category D with a longer name",
			"[en] Category B1 (not translated)",
			"[en] Category A",
			"[en] Category B",
		]);
		await expectNoHorizontalOverflow(page);
		expect(errors).toEqual([]);
	});

	test("each locale has its own lanes; untranslated categories are left out", async ({ page }) => {
		await page.goto("/cs");
		await expect(page.getByRole("heading", { name: "[cs] Featured designs" })).toBeVisible();
		await expect(cardTitles(page, "[cs] Featured designs").first()).toHaveText("[cs] Halo project");
		await expect(cardTitles(page, "Procházet podle kategorií")).toHaveText([
			"[cs] Category D with a longer name",
			"[cs] Category A",
			"[cs] Category B",
		]);
		await expectNoHorizontalOverflow(page);
	});

	test("a lane is one scrolling row from sm up, and a column of four on phones", async ({
		page,
	}) => {
		await page.goto("/en");
		const lane = page.getByRole("region", { name: "[en] Featured designs" }).getByRole("list");
		const cards = lane.getByRole("article");
		const tops = await cards.evaluateAll((elements) =>
			elements.map((element) => Math.round(element.getBoundingClientRect().top)),
		);
		if (isMobile(page)) {
			await expect(cards).toHaveCount(4);
			expect(new Set(tops).size).toBe(4);
		} else {
			await expect(cards).toHaveCount(7);
			expect(new Set(tops).size).toBe(1);
			const scrolls = await lane.evaluate((list) => list.scrollWidth > list.clientWidth);
			expect(scrolls).toBe(true);
		}
		await expectNoHorizontalOverflow(page);
	});

	for (const locale of ["en", "cs"] as const) {
		test(`has no accessibility violations in ${locale}`, async ({ page }) => {
			await page.goto(`/${locale}`);
			await expectNoA11yViolations(page);
		});
	}
});

test.describe("about page", () => {
	for (const locale of ["en", "cs"] as const) {
		test(`is built from its blocks, the leading Hero as the heading, in ${locale}`, async ({
			page,
		}) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}/about`);
			expect(response?.status()).toBe(200);
			// The CMS title names the document but isn't shown on the page.
			await expect(page).toHaveTitle(`[${locale}] About | Gerhat Manufacturing`);
			await expect(page.getByRole("main").getByText(`[${locale}] About`)).toHaveCount(0);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Hero heading`);
			await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
			await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(
				`[${locale}] Heading`,
			);
			await expectNoHorizontalOverflow(page);
			await expectNoA11yViolations(page);
			expect(errors).toEqual([]);
		});
	}

	test("the language switch keeps the About page", async ({ page }) => {
		await page.goto("/en/about");
		if ((page.viewportSize()?.width ?? 0) < 1024) {
			await page.getByRole("button", { name: "Menu" }).click();
		}
		await page.getByRole("link", { name: "Čeština" }).filter({ visible: true }).click();
		await expect(page).toHaveURL(/\/cs\/about$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("[cs] Hero heading");
	});
});

test.describe("privacy note", () => {
	for (const locale of ["en", "cs"] as const) {
		test(`describes the cookie and videos in ${locale}`, async ({ page }) => {
			const response = await page.goto(`/${locale}/privacy`);
			expect(response?.status()).toBe(200);
			const main = page.getByRole("main");
			await expect(main).toContainText(locale === "en" ? '"lang"' : "„lang“");
			await expect(main).toContainText("youtube-nocookie.com");
			await expectNoHorizontalOverflow(page);
			await expectNoA11yViolations(page);
		});
	}
});

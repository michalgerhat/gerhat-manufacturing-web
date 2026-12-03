import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openLanguageSwitch } from "./language-switch";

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

/** Below `md` a lane is a grid of four instead of a scrolling row. */
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

const enLane = [
	"[en] Halo design",
	"[en] Standard design 7 (not translated)",
	"[en] Standard design 2",
	"[en] Standard design 1",
	"[en] Standard design 3",
	"[en] Standard design 4",
	"[en] Standard design 5",
];

test.describe("home page", () => {
	test("shows the hero, the design lanes and other blocks, then the categories", async ({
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
			"[en] Standard design 6",
			"[en] Standard design 5",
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
		await expect(cardTitles(page, "[cs] Featured designs").first()).toHaveText("[cs] Halo design");
		await expect(cardTitles(page, "Procházet podle kategorií")).toHaveText([
			"[cs] Category D with a longer name",
			"[cs] Category A",
			"[cs] Category B",
		]);
		await expectNoHorizontalOverflow(page);
	});

	// Below md both lanes are a grid of four: two columns from 31.25rem (500px), one below.
	for (const [width, columns] of [
		[700, 2],
		[520, 2],
		[480, 1],
	] as const) {
		test(`at ${width}px both lanes are a grid of four in ${columns} column(s)`, async ({
			page,
		}) => {
			test.skip(isMobile(page), "the desktop project sets the width");
			await page.setViewportSize({ width, height: 900 });
			await page.goto("/en");
			for (const name of ["[en] Featured designs", "[en] Rich lane heading"]) {
				const cards = page.getByRole("region", { name }).getByRole("article");
				await expect(cards).toHaveCount(4);
				const boxes = await cards.evaluateAll((elements) =>
					elements.map((element) => {
						const box = element.getBoundingClientRect();
						return { left: Math.round(box.left), top: Math.round(box.top) };
					}),
				);
				expect(new Set(boxes.map((box) => box.left)).size).toBe(columns);
				expect(new Set(boxes.map((box) => box.top)).size).toBe(4 / columns);
			}
			await expect(page.getByRole("button", { name: "Next designs" })).toHaveCount(0);
			await expectNoHorizontalOverflow(page);
		});
	}

	test("a lane is one scrolling row from md up, and a grid of four on phones", async ({ page }) => {
		await page.goto("/en");
		const lane = page.getByRole("region", { name: "[en] Featured designs" }).getByRole("list");
		const cards = lane.getByRole("article");
		const tops = await cards.evaluateAll((elements) =>
			elements.map((element) => Math.round(element.getBoundingClientRect().top)),
		);
		if (isMobile(page)) {
			// The phone project (Pixel 7, 412px) is narrower than 31.25rem: one column.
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

	test("a rich lane centres its heading and text above its designs, beside its media", async ({
		page,
	}) => {
		await page.goto("/cs");
		const section = page.getByRole("region", { name: "[cs] Rich lane heading" });
		await expect(section.getByText("[cs] Rich lane text.")).toBeVisible();
		const cards = section.getByRole("article");
		await expect(cards).toHaveCount(isMobile(page) ? 4 : 6);
		const heading = await section.getByRole("heading", { level: 2 }).boundingBox();
		const caption = await section.getByText("[cs] Rich lane text.").boundingBox();
		const media = await section.getByRole("img", { name: "Placeholder rich-lane" }).boundingBox();
		const first = await cards.first().boundingBox();
		// The text stands above the cards, never on the media's visible part.
		expect((caption?.y ?? 0) + (caption?.height ?? 0)).toBeLessThanOrEqual(first?.y ?? 0);
		// The button stands centred below every card.
		const button = await section.getByRole("link", { name: "[cs] Rich lane action" }).boundingBox();
		const last = await cards.last().boundingBox();
		expect(button?.y ?? 0).toBeGreaterThanOrEqual((last?.y ?? 0) + (last?.height ?? 0));
		const lane = await section.getByRole("list").boundingBox();
		const laneMiddle = (lane?.x ?? 0) + (lane?.width ?? 0) / 2;
		const buttonMiddle = (button?.x ?? 0) + (button?.width ?? 0) / 2;
		if (isMobile(page)) expect(Math.abs(buttonMiddle - laneMiddle)).toBeLessThan(2);
		if (isMobile(page)) {
			// A full-width banner above the text.
			expect(Math.abs(media?.x ?? 1)).toBeLessThan(1);
			expect(media?.y ?? 0).toBeLessThan(heading?.y ?? 0);
		} else {
			// The media fills the column before the cards and reaches above and below them.
			expect((media?.x ?? 0) + (media?.width ?? 0)).toBeLessThanOrEqual((first?.x ?? 0) + 1);
			expect(heading?.x ?? 0).toBeGreaterThanOrEqual((media?.x ?? 0) + (media?.width ?? 0) - 1);
			expect(media?.y ?? 0).toBeLessThan(heading?.y ?? 0);
			expect((media?.y ?? 0) + (media?.height ?? 0)).toBeGreaterThan(
				(first?.y ?? 0) + (first?.height ?? 0),
			);
		}
		await expectNoHorizontalOverflow(page);
	});

	test("a rich lane with its media on the right runs its cards in from the left", async ({
		page,
	}) => {
		await page.goto("/en");
		const section = page.getByRole("region", { name: "[en] Rich lane, media right" });
		const cards = section.getByRole("article");
		await expect(cards).toHaveCount(isMobile(page) ? 4 : 5);
		const heading = await section.getByRole("heading", { level: 2 }).boundingBox();
		const media = await section
			.getByRole("img", { name: "Placeholder rich-lane-right" })
			.boundingBox();
		const first = await cards.first().boundingBox();
		if (isMobile(page)) {
			expect(Math.abs(media?.x ?? 1)).toBeLessThan(1);
			expect(media?.y ?? 0).toBeLessThan(heading?.y ?? 0);
		} else {
			// The cards and the text start before the media, which reaches the screen's end.
			expect((first?.x ?? 0) + (first?.width ?? 0)).toBeLessThanOrEqual((media?.x ?? 0) + 1);
			expect((heading?.x ?? 0) + (heading?.width ?? 0)).toBeLessThanOrEqual((media?.x ?? 0) + 1);
			const width = page.viewportSize()?.width ?? 0;
			expect(Math.abs((media?.x ?? 0) + (media?.width ?? 0) - width)).toBeLessThan(2);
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
		await openLanguageSwitch(page);
		await page.getByRole("link", { name: "Čeština" }).filter({ visible: true }).click();
		await expect(page).toHaveURL(/\/cs\/about$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("[cs] Hero heading");
	});
});

test.describe("AI disclosure", () => {
	for (const locale of ["en", "cs"] as const) {
		test(`says what is built with AI and what is made by hand in ${locale}`, async ({ page }) => {
			const response = await page.goto(`/${locale}/ai-disclosure`);
			expect(response?.status()).toBe(200);
			const main = page.getByRole("main");
			await expect(main.getByRole("heading", { level: 2 })).toHaveText(
				locale === "en"
					? ["How this site was built", "What's made by hand"]
					: ["Jak tento web vznikl", "Co je ruční práce"],
			);
			await expect(main).toContainText("Printables");
			await expectNoHorizontalOverflow(page);
			await expectNoA11yViolations(page);
		});
	}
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

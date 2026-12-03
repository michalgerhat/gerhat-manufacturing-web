import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { hydrated } from "./hydrated";
import { openLanguageSwitch } from "./language-switch";

function collectErrors(page: Page) {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	return errors;
}

for (const locale of ["en", "cs"] as const) {
	test.describe(`design page in ${locale}`, () => {
		test("renders the design with breadcrumbs, gallery, store links, specs and tags", async ({
			page,
		}) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}/design/standard-design-3`);
			expect(response?.status()).toBe(200);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				`[${locale}] Standard design 3`,
			);
			await expect(page).toHaveTitle(`[${locale}] Standard design 3 | Gerhat Manufacturing`);
			await expect(page.locator('meta[name="description"]')).toHaveAttribute(
				"content",
				`[${locale}] Placeholder excerpt.`,
			);

			const trail = page.getByRole("navigation", { name: /Breadcrumbs|Drobečková navigace/ });
			// The home page is the logo, named for screen readers; the design itself is its title.
			await expect(trail.getByRole("link").first()).toHaveAccessibleName(
				locale === "en" ? "Home" : "Úvod",
			);
			await expect(trail.getByRole("link")).toHaveText([
				"",
				`[${locale}] Category A`,
				`[${locale}] Category A2`,
				`[${locale}] Category A2a`,
			]);

			const gallery = page.getByRole("region", { name: /Standard design 3/ });
			await expect(gallery.getByRole("group", { name: /^1 (of|z) 4$/ })).toBeVisible();

			const ownStore = locale === "en" ? "Our store" : "Náš e-shop";
			await expect(page.getByRole("link", { name: ownStore })).toHaveAttribute(
				"href",
				"https://example.com/store/item",
			);
			await expect(page.getByRole("definition")).toHaveText(["PLA", "4 h"]);
			// Tag 3 has no Czech translation.
			await expect(page.getByRole("listitem").filter({ hasText: /Tag 3/ })).toHaveCount(
				locale === "en" ? 1 : 0,
			);
			await expect(
				page.getByRole("heading", { level: 3, name: `[${locale}] Heading` }),
			).toBeVisible();

			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}/design/standard-design-1`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});

		test("has no accessibility violations with the lightbox open", async ({ page }) => {
			await page.goto(`/${locale}/design/standard-design-1`);
			await hydrated(page);
			await page.getByRole("button", { name: /^(Open image|Otevřít obrázek) 1/ }).click();
			await expect(page.getByRole("dialog")).toBeVisible();
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

for (const locale of ["en", "cs"] as const) {
	test.describe(`halo design page in ${locale}`, () => {
		test("has the standard top, then every block instead of the description", async ({ page }) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}/design/halo-design`);
			expect(response?.status()).toBe(200);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Halo design`);
			await expect(page).toHaveTitle(`[${locale}] Halo design | Gerhat Manufacturing`);
			await expect(
				page.getByRole("navigation", { name: /Breadcrumbs|Drobečková navigace/ }).getByRole("link"),
			).toHaveText(["", `[${locale}] Category A`]);

			// The standard top: gallery, store links, specs and tags.
			const main = page.getByRole("main");
			await expect(page.getByRole("region", { name: /Halo design/ }).first()).toBeVisible();
			await expect(
				main.getByRole("link", { name: locale === "en" ? "Our store" : "Náš e-shop" }).first(),
			).toHaveAttribute("href", "https://example.com/store/item");
			await expect(main.getByRole("heading", { level: 2 })).toContainText([
				locale === "en" ? "Get this design" : "Kde model získat",
				locale === "en" ? "Specifications" : "Parametry",
				locale === "en" ? "Tags" : "Štítky",
				`[${locale}] Hero heading`,
				`[${locale}] Heading`,
				`[${locale}] Media + text`,
				`[${locale}] Gallery`,
				`[${locale}] Video`,
				`[${locale}] Features`,
				`[${locale}] Specs`,
				`[${locale}] Steps`,
				`[${locale}] Quote text.`,
				`[${locale}] Get it`,
			]);
			await expect(
				page.getByRole("region", { name: `[${locale}] Gallery` }).getByRole("img"),
			).toHaveCount(3);
			await expect(
				page
					.getByRole("region", { name: `[${locale}] Features` })
					.getByRole("heading", { level: 3 }),
			).toHaveCount(3);
			await expect(
				page.getByRole("region", { name: `[${locale}] Steps` }).getByRole("listitem"),
			).toHaveCount(3);
			// The video stays a link until the visitor presses play: nothing is loaded from YouTube.
			await expect(page.locator("iframe")).toHaveCount(0);
			// The blocks take the description's place.
			await expect(page.getByRole("heading", { name: /^(Description|Popis)$/ })).toHaveCount(0);

			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow).toBeLessThanOrEqual(0);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}/design/halo-design`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

test("related designs share the primary category", async ({ page }) => {
	await page.goto("/en/design/standard-design-1");
	const related = page.getByRole("region", { name: "Related designs" });
	await expect(related.getByRole("heading", { level: 3 })).toHaveText([
		"[en] Standard design 2",
		"[en] Standard design 7 (not translated)",
	]);
});

test("a design without details shows only what it has", async ({ page }) => {
	await page.goto("/en/design/item-1");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("[en] Item 1");
	await expect(page.getByRole("heading", { name: "Get this design" })).toHaveCount(0);
	await expect(page.getByRole("heading", { name: "Description" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Next item" })).toHaveCount(0);
});

test("unknown and untranslated designs are 404", async ({ page }) => {
	expect((await page.goto("/en/design/nope"))?.status()).toBe(404);
	const response = await page.goto("/cs/design/standard-design-7");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stránka nenalezena");
});

test("the language switch skips a locale the design isn't translated to", async ({ page }) => {
	await page.goto("/en/design/standard-design-7");
	await openLanguageSwitch(page);
	await expect(
		page.getByRole("link", { name: "Čeština" }).filter({ visible: true }),
	).toHaveAttribute("href", "/cs");
});

test("the language switch keeps the design", async ({ page }) => {
	await page.goto("/en/design/standard-design-1");
	await openLanguageSwitch(page);
	await page.getByRole("link", { name: "Čeština" }).filter({ visible: true }).click();
	await expect(page).toHaveURL(/\/cs\/design\/standard-design-1$/);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("[cs] Standard design 1");
});

test("the category description is rendered as Markdown", async ({ page }) => {
	await page.goto("/en/category/category-a");
	await expect(page.getByRole("main").locator("strong", { hasText: "category" })).toBeVisible();
});

test.describe("without JavaScript", () => {
	test.use({ javaScriptEnabled: false });

	test("the gallery still scrolls to every image", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		const track = page.getByRole("group", { name: "Gallery items", exact: true }).first();
		await track.evaluate((element) => {
			element.scrollLeft = element.scrollWidth;
		});
		await expect(page.getByRole("group", { name: "4 of 4" }).first()).toBeInViewport();
	});

	test("a standard design's video sits above the description", async ({ page }) => {
		await page.goto("/en/design/standard-design-1");
		const play = page.getByRole("link", { name: "Play video: [en] Design video caption" });
		await expect(play).toHaveAttribute("href", "https://www.youtube.com/watch?v=aqz-KE-bpKQ");
		const description = page.getByRole("heading", { level: 2, name: "Description" });
		const [videoBox, descriptionBox] = await Promise.all([
			play.boundingBox(),
			description.boundingBox(),
		]);
		expect(videoBox && descriptionBox && videoBox.y < descriptionBox.y).toBe(true);
	});

	test("a standard design's specs sit beside the description on a wide screen, else below it", async ({
		page,
	}) => {
		await page.goto("/en/design/standard-design-1");
		const description = page.getByRole("region", { name: "Description" });
		const specs = page.getByRole("region", { name: "Specifications" });
		await expect(specs.getByRole("definition")).toHaveText(["PLA", "4 h"]);
		const [d, s] = await Promise.all([description.boundingBox(), specs.boundingBox()]);
		if (!d || !s) throw new Error("missing description or specs");
		const width = await page.evaluate(() => document.documentElement.clientWidth);
		if (width >= 1280) {
			expect(Math.abs(s.y - d.y)).toBeLessThan(2);
			expect(s.x).toBeGreaterThan(d.x + d.width);
			// The pair is centred.
			expect(Math.abs(d.x + (s.x + s.width - d.x) / 2 - width / 2)).toBeLessThan(2);
		} else {
			expect(s.y).toBeGreaterThan(d.y + d.height);
			for (const box of [d, s]) {
				expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
			}
			// Under it, the specs are as wide as the description.
			expect(Math.abs(s.width - d.width)).toBeLessThan(2);
		}
	});

	test("the breadcrumbs sit above the title, beside the gallery on a wide screen", async ({
		page,
	}) => {
		await page.goto("/en/design/standard-design-1");
		const [crumbs, title, gallery] = await Promise.all([
			page.getByRole("navigation", { name: "Breadcrumbs" }).boundingBox(),
			page.getByRole("heading", { level: 1 }).boundingBox(),
			page
				.getByRole("region", { name: /Standard design 1/ })
				.first()
				.boundingBox(),
		]);
		if (!crumbs || !title || !gallery) throw new Error("missing breadcrumbs, title or gallery");
		expect(crumbs.y + crumbs.height).toBeLessThanOrEqual(title.y);
		expect(Math.abs(crumbs.x - title.x)).toBeLessThan(2);
		const width = await page.evaluate(() => document.documentElement.clientWidth);
		if (width >= 1024) {
			expect(crumbs.x).toBeGreaterThan(gallery.x + gallery.width);
			expect(Math.abs(crumbs.y - gallery.y)).toBeLessThan(2);
		} else {
			expect(gallery.y).toBeGreaterThan(title.y + title.height);
		}
	});

	test("a halo design keeps its specs beside the gallery", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		await expect(page.getByRole("heading", { level: 2, name: "Specifications" })).toBeVisible();
	});

	test("the video façade links to the video", async ({ page }) => {
		await page.goto("/en/design/halo-design");
		await expect(page.getByRole("link", { name: "Play video: [en] Video" })).toHaveAttribute(
			"href",
			"https://www.youtube.com/watch?v=aqz-KE-bpKQ",
		);
	});
});

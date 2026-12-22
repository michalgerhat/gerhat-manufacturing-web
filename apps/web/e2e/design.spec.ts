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

for (const locale of ["en", "cs"] as const) {
	test.describe(`a halo design opened by its blocks in ${locale}`, () => {
		const soon = locale === "en" ? "Coming soon" : "Již brzy";

		test("has the standard content below the blocks", async ({ page }) => {
			const errors = collectErrors(page);
			await page.goto(`/${locale}/design/item-29`);
			// The blocks have no heading, so the title is the page's (hidden) one, and the standard
			// content repeats it below them.
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Item 29`);
			await expect(page.getByRole("navigation", { name: /Breadcrumbs|Drobečková/ })).toHaveCount(1);
			const details = page.locator("#details");
			await expect(details.getByRole("heading", { level: 2 })).toHaveText(`[${locale}] Item 29`);
			await expect(details.getByRole("link", { name: /Printables/ })).toBeVisible();
			const soonBox = await page.getByRole("button", { name: soon }).boundingBox();
			const detailsBox = await details.boundingBox();
			expect(detailsBox?.y).toBeGreaterThan(soonBox?.y ?? Number.POSITIVE_INFINITY);
			expect(errors).toEqual([]);
		});

		test("shows only the blocks when the standard content is hidden", async ({ page }) => {
			await page.goto(`/${locale}/design/item-30`);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Item 30`);
			await expect(page.getByRole("button", { name: soon })).toBeDisabled();
			await expect(page.locator("#details")).toHaveCount(0);
			await expect(page.getByRole("main").getByRole("link", { name: /Printables/ })).toHaveCount(0);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}/design/item-29`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

for (const locale of ["en", "cs"] as const) {
	test.describe(`a halo design with tabs in ${locale}`, () => {
		const url = `/${locale}/design/tabbed-design`;
		const tabs = (page: Page) => page.getByRole("main").locator("h2 > button[aria-expanded]");

		test("has its blocks above the tabs and the standard content below them", async ({ page }) => {
			const errors = collectErrors(page);
			await page.goto(url);
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(`[${locale}] Tabbed design`);
			// The empty tab is left out.
			await expect(tabs(page)).toHaveText([
				`[${locale}] Features`,
				`[${locale}] Bill of materials`,
				`[${locale}] Build guide`,
				`[${locale}] Resources`,
			]);
			await expect(page.getByRole("heading", { name: `[${locale}] Feature 1` })).toBeVisible();
			await expect(page.getByRole("heading", { name: `[${locale}] In detail` })).toBeVisible();
			await expect(page.getByRole("heading", { name: `[${locale}] Assembly` })).toBeHidden();
			const [tabsBox, detailsBox] = await Promise.all([
				tabs(page).first().boundingBox(),
				page.locator("#details").boundingBox(),
			]);
			expect(detailsBox?.y).toBeGreaterThan(tabsBox?.y ?? Number.POSITIVE_INFINITY);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`${url}?tab=build-guide`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

for (const width of [1280, 1024, 768, 375]) {
	test(`tabs fit the screen at ${width} px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/en/design/tabbed-design");
		const [client, scroll] = await page.evaluate(() => [
			document.documentElement.clientWidth,
			document.documentElement.scrollWidth,
		]);
		expect(scroll).toBe(client);
		// A row of four tabs from 768 px up, else sections one under another. At 768 px these labels
		// (with their `[en]`) don't fit: the row stays one line and scrolls sideways instead.
		const buttons = page.getByRole("main").getByRole(width >= 768 ? "tab" : "button", {
			name: /^\[en\] (Features|Bill of materials|Build guide|Resources)$/,
		});
		await expect(buttons).toHaveCount(4);
		const boxes = await Promise.all((await buttons.all()).map((button) => button.boundingBox()));
		const rows = new Set(boxes.map((box) => Math.round(box?.y ?? -1)));
		expect(rows.size).toBe(width >= 768 ? 1 : 4);
		if (width >= 768) {
			const scrolls = await buttons.first().evaluate((button) => {
				const row = button.parentElement;
				return !!row && row.scrollWidth > row.clientWidth;
			});
			expect(scrolls).toBe(width < 1024);
		}
	});
}

for (const width of [1280, 1024, 768, 375]) {
	test(`image blocks fill the screen or stay in the page column at ${width} px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto("/en/design/item-29");
		const [client, scroll] = await page.evaluate(() => [
			document.documentElement.clientWidth,
			document.documentElement.scrollWidth,
		]);
		expect(scroll).toBe(client);
		const full = await page.getByRole("img", { name: "Placeholder image-full" }).boundingBox();
		expect(full?.x).toBeCloseTo(0, 0);
		expect(full?.width).toBeCloseTo(client ?? 0, 0);
		const photo = await page
			.getByRole("img", { name: "Placeholder image-contained" })
			.boundingBox();
		expect(photo?.x).toBeGreaterThanOrEqual(15);
		expect(photo?.width).toBeLessThanOrEqual(1000);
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

test("the gallery row runs from one edge of the window to the other", async ({ page }) => {
	await page.goto("/en/design/halo-design");
	const row = page.getByRole("region", { name: "[en] Gallery", exact: true }).getByRole("list");
	const box = await row.boundingBox();
	const width = await page.evaluate(() => document.documentElement.clientWidth);
	expect(box?.x).toBeCloseTo(0, 0);
	expect(box?.width).toBeCloseTo(width, 0);
	// Nothing sticks out of the page.
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
});

test("related designs picked in the CMS replace the automatic ones, in their order", async ({
	page,
}) => {
	await page.goto("/en/design/standard-design-4");
	const related = page.getByRole("region", { name: "Related designs" });
	await expect(related.getByRole("heading", { level: 3 })).toHaveText([
		"[en] Halo design",
		"[en] Standard design 7 (not translated)",
		"[en] Standard design 5",
	]);
});

test("a design with related designs turned off has no such section", async ({ page }) => {
	await page.goto("/en/design/standard-design-5");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	await expect(page.getByRole("region", { name: "Related designs" })).toHaveCount(0);
});

test("a halo design's accent colour styles its buttons", async ({ page }) => {
	const background = async (path: string) => {
		await page.goto(path);
		return page
			.getByRole("link", { name: "99 CZK – Our store" })
			.first()
			.evaluate((link) => getComputedStyle(link).backgroundColor);
	};
	expect(await background("/en/design/halo-design")).toBe("rgb(15, 118, 110)");
	// Elsewhere the site's own accent.
	expect(await background("/en/design/standard-design-1")).not.toBe("rgb(15, 118, 110)");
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

	test("an address with a tab shows that tab", async ({ page }) => {
		await page.goto("/en/design/tabbed-design?tab=build-guide");
		await expect(page.getByRole("heading", { name: "[en] Assembly" })).toBeVisible();
		await expect(page.getByRole("heading", { name: "[en] In detail" })).toBeHidden();
		// The tab in the row, or the section's button in the accordion.
		await expect(
			page
				.getByRole("tab", { name: "[en] Build guide", selected: true })
				.or(page.getByRole("button", { name: "[en] Build guide", expanded: true })),
		).toBeVisible();
	});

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

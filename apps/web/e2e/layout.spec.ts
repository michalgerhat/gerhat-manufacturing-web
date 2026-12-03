import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openLanguageSwitch } from "./language-switch";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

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

test.describe("paths without a locale", () => {
	test("redirect to the same page in the visitor's language", async ({ request }) => {
		const response = await request.get("/about?ref=x", {
			maxRedirects: 0,
			headers: { "Accept-Language": "de" },
		});
		expect(response.status()).toBe(302);
		expect(response.headers().location).toBe("/en/about?ref=x");
		expect(response.headers()["cache-control"]).toContain("no-store");
		expect(response.headers().vary).toContain("Cookie");
	});

	test("follow the lang cookie, then Accept-Language", async ({ request }) => {
		const byCookie = await request.get("/design/standard-design-1", {
			maxRedirects: 0,
			headers: { "Accept-Language": "en", Cookie: "lang=cs" },
		});
		expect(byCookie.headers().location).toBe("/cs/design/standard-design-1");
		const byHeader = await request.get("/privacy", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs-CZ,cs;q=0.9" },
		});
		expect(byHeader.headers().location).toBe("/cs/privacy");
		const disclosure = await request.get("/ai-disclosure", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs-CZ,cs;q=0.9" },
		});
		expect(disclosure.headers().location).toBe("/cs/ai-disclosure");
	});

	test("open the page in the browser", async ({ page }) => {
		await page.goto("/about");
		await expect(page).toHaveURL(/\/en\/about$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("[en] Hero heading");
	});

	test("an unsupported language stays a 404", async ({ request }) => {
		const response = await request.get("/de/about", { maxRedirects: 0 });
		expect(response.status()).toBe(404);
	});
});

test.describe("/ redirect", () => {
	test("defaults to English", async ({ request }) => {
		const response = await request.get("/", {
			maxRedirects: 0,
			headers: { "Accept-Language": "de" },
		});
		expect(response.status()).toBe(302);
		expect(response.headers().location).toBe("/en");
		expect(response.headers()["cache-control"]).toContain("no-store");
	});

	test("follows Accept-Language", async ({ request }) => {
		const response = await request.get("/", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs-CZ,cs;q=0.9,en;q=0.8" },
		});
		expect(response.headers().location).toBe("/cs");
	});

	test("ignores a malformed lang cookie", async ({ request }) => {
		const response = await request.get("/", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs", Cookie: "lang=%E0%A4%A" },
		});
		expect(response.headers().location).toBe("/cs");
	});

	test("redirects HEAD requests too", async ({ request }) => {
		const response = await request.head("/", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs" },
		});
		expect([302, 307]).toContain(response.status());
		expect(response.headers().location).toBe("/cs");
	});

	test("prefers the lang cookie", async ({ request }) => {
		const response = await request.get("/", {
			maxRedirects: 0,
			headers: { "Accept-Language": "cs", Cookie: "lang=en" },
		});
		expect(response.headers().location).toBe("/en");
	});
});

for (const locale of ["en", "cs"] as const) {
	test.describe(`layout in ${locale}`, () => {
		test("renders header, menu and footer without errors", async ({ page }) => {
			const errors = collectErrors(page);
			const response = await page.goto(`/${locale}`);
			expect(response?.status()).toBe(200);
			await expect(page.locator("html")).toHaveAttribute("lang", locale);
			await expect(page).toHaveTitle("Gerhat Manufacturing");
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				`[${locale}] Home hero heading`,
			);
			const footer = page.getByRole("contentinfo");
			await expect(footer.getByRole("link", { name: `[${locale}] Category A` })).toHaveAttribute(
				"href",
				`/${locale}/category/category-a`,
			);
			await expect(footer.getByRole("link", { name: "hello@example.com" })).toBeVisible();
			// The platform name is shown exactly as entered in the CMS.
			await expect(footer.getByRole("link", { name: "Printables" })).toHaveAttribute(
				"href",
				"https://example.com/printables",
			);
			await expectNoHorizontalOverflow(page);
			expect(errors).toEqual([]);
		});

		test("has no accessibility violations", async ({ page }) => {
			await page.goto(`/${locale}`);
			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect(results.violations).toEqual([]);
		});
	});
}

test("menu links are in the server HTML, including dropdown children", async ({ request }) => {
	const html = await (await request.get("/en")).text();
	expect(html).toContain('href="/en/category/category-a1"');
	expect(html).toContain('href="/en/category/category-b1"');
	// Hidden from the menu, and third-level categories are not in the header.
	expect(html).not.toContain('href="/en/category/category-c"');
	expect(html).not.toContain('href="/en/category/category-a2a"');
});

test("untranslated categories are left out of the Czech menu", async ({ request }) => {
	const html = await (await request.get("/cs")).text();
	expect(html).toContain('href="/cs/category/category-b"');
	expect(html).not.toContain("category-b1");
});

test("desktop dropdown works with the keyboard", async ({ page }) => {
	test.skip(isMobile(page), "desktop navigation");
	await page.goto("/en");
	const nav = page.getByRole("navigation", { name: "Main navigation" });
	const category = nav.getByRole("link", { name: "[en] Category A", exact: true });
	const firstLink = nav.getByRole("link", { name: "All in [en] Category A" });
	// Tab from the site name to the first category: keyboard focus shows its sub-categories.
	await page.getByRole("link", { name: "Gerhat Manufacturing home" }).focus();
	await page.keyboard.press("Tab");
	await expect(category).toBeFocused();
	await expect(category).toHaveAttribute("aria-expanded", "true");
	await page.keyboard.press("Tab");
	await expect(firstLink).toBeFocused();
	// Escape closes the list and puts focus back on the category without reopening it.
	await page.keyboard.press("Escape");
	await expect(category).toHaveAttribute("aria-expanded", "false");
	await expect(firstLink).toBeHidden();
	await expect(category).toBeFocused();
});

test("tabbing past a desktop dropdown closes it", async ({ page }) => {
	test.skip(isMobile(page), "desktop navigation");
	await page.goto("/en");
	const nav = page.getByRole("navigation", { name: "Main navigation" });
	await page.getByRole("link", { name: "Gerhat Manufacturing home" }).focus();
	await page.keyboard.press("Tab");
	// Through "All in", A1 and A2, then on to Category B.
	for (const _ of ["all", "A1", "A2"]) await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	const categoryB = nav.getByRole("link", { name: "[en] Category B", exact: true });
	await expect(categoryB).toBeFocused();
	await expect(nav.getByRole("link", { name: "[en] Category A1" })).toBeHidden();
	await expect(categoryB).toHaveAttribute("aria-expanded", "true");
});

test("clicking a desktop dropdown link navigates", async ({ page }) => {
	test.skip(isMobile(page), "desktop navigation");
	await page.goto("/en");
	const nav = page.getByRole("navigation", { name: "Main navigation" });
	await nav.getByRole("link", { name: "[en] Category A", exact: true }).hover();
	await nav.getByRole("link", { name: "[en] Category A2", exact: true }).click();
	await expect(page).toHaveURL(/\/en\/category\/category-a2$/);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("[en] Category A2");
});

test("the chevron flips while the dropdown is open", async ({ page }) => {
	test.skip(isMobile(page), "desktop navigation");
	await page.goto("/en");
	const category = page
		.getByRole("navigation", { name: "Main navigation" })
		.getByRole("link", { name: "[en] Category A", exact: true });
	const chevron = category.locator("svg");
	await expect(chevron).toHaveCSS("rotate", "none");
	await category.hover();
	await expect(chevron).toHaveCSS("rotate", "180deg");
	await page.getByRole("heading", { level: 1 }).hover();
	await expect(chevron).toHaveCSS("rotate", "none");
});

test("clicking a mobile drawer link navigates", async ({ page }) => {
	test.skip(!isMobile(page), "mobile navigation");
	await page.goto("/en");
	await page.getByRole("button", { name: "Menu" }).click();
	await page
		.getByRole("dialog", { name: "Menu" })
		.getByRole("link", { name: "[en] Category A1" })
		.click();
	await expect(page).toHaveURL(/\/en\/category\/category-a1$/);
});

test("mobile drawer opens, lists the menu and closes", async ({ page }) => {
	test.skip(!isMobile(page), "mobile navigation");
	await page.goto("/en");
	const button = page.getByRole("button", { name: "Menu" });
	await button.click();
	const drawer = page.getByRole("dialog", { name: "Menu" });
	await expect(drawer.getByRole("link", { name: "[en] Category A2" })).toBeVisible();
	await expect(drawer.getByRole("button", { name: "Language: English" })).toBeVisible();
	// Fully on screen once the slide-in animation has finished.
	await expect
		.poll(async () => {
			const box = await drawer.boundingBox();
			return !!box && box.x >= 0 && box.x + box.width <= (page.viewportSize()?.width ?? 0);
		})
		.toBe(true);
	await drawer.getByRole("button", { name: "Close menu" }).click();
	await expect(drawer).toBeHidden();
	await expect(button).toBeFocused();
});

test("language switch keeps the path and remembers the choice", async ({ page, context }) => {
	await page.goto("/en/some/page?sort=name-asc");
	await openLanguageSwitch(page);
	const link = page.getByRole("link", { name: "Čeština" }).filter({ visible: true });
	await expect(link).toHaveAttribute("href", "/cs/some/page?sort=name-asc");
	await expect(link).toHaveAttribute("hreflang", "cs");
	await link.click();
	await expect(page).toHaveURL(/\/cs\/some\/page\?sort=name-asc$/);
	await expect(page.locator("html")).toHaveAttribute("lang", "cs");
	const cookie = (await context.cookies()).find((candidate) => candidate.name === "lang");
	expect(cookie?.value).toBe("cs");
	expect(cookie?.sameSite).toBe("Lax");
});

test("unknown pages are 404 in the visitor's language", async ({ page }) => {
	const response = await page.goto("/cs/does-not-exist");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stránka nenalezena");
	await expect(page.getByRole("banner")).toBeVisible();
	await expect(
		page
			.getByRole("navigation", { name: "Procházet kategorie" })
			.getByRole("link", { name: "[cs] Category A" }),
	).toHaveAttribute("href", "/cs/category/category-a");
});

test("the 404 page has no accessibility violations", async ({ page }) => {
	await page.goto("/en/does-not-exist");
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
		.analyze();
	expect(results.violations).toEqual([]);
});

test("an unsupported locale is a 404", async ({ page }) => {
	const response = await page.goto("/de");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});

test("skip link moves focus to the main content", async ({ page }) => {
	await page.goto("/en");
	await page.keyboard.press("Tab");
	const skip = page.getByRole("link", { name: "Skip to content" });
	await expect(skip).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.locator("main")).toBeFocused();
});

test("the header highlights the top-level category for every page below it", async ({ page }) => {
	test.skip(isMobile(page), "desktop navigation");
	// The highlight: a 2px accent line along the bottom of the item (a border on `::after`,
	// transparent while the item is neither current nor hovered).
	const bottomLine = (link: Locator) =>
		link.evaluate((el) => {
			const line = getComputedStyle(el, "::after");
			return `${line.borderBottomWidth} ${line.borderBottomColor}`;
		});
	const topLevel = () =>
		page
			.getByRole("navigation", { name: "Main navigation" })
			.getByRole("link", { name: "[en] Category A", exact: true });
	// The category itself, a sub-category, a third-level category, and a design in A1.
	for (const path of [
		"/en/category/category-a",
		"/en/category/category-a1",
		"/en/category/category-a2a",
		"/en/design/standard-design-1",
	]) {
		await page.goto(path);
		expect(await bottomLine(topLevel())).toBe("2px oklch(0.424 0.199 265.638)");
	}
	await page.goto("/en/category/category-b");
	expect(await bottomLine(topLevel())).toBe("2px rgba(0, 0, 0, 0)");
});

test("header items show a light line on hover; footer links turn accent", async ({ page }) => {
	test.skip(isMobile(page), "mouse hover on the desktop header");
	await page.goto("/en/category/category-a");
	const item = page
		.getByRole("navigation", { name: "Main navigation" })
		.getByRole("link", { name: "[en] Category D with a longer name" });
	const line = () => item.evaluate((el) => getComputedStyle(el, "::after").borderBottomColor);
	expect(await line()).toBe("rgba(0, 0, 0, 0)");
	await item.hover();
	// The accent at 35%: lighter than the current item's line.
	await expect.poll(line).toMatch(/^oklch\(0\.424 0\.199 265\.638 \/ 0\.35\)$/);

	// Icon-only buttons turn the icon accent instead of showing a line.
	const search = page.getByRole("banner").getByRole("button", { name: "Search", exact: true });
	await search.hover();
	await expect(search).toHaveCSS("color", "oklch(0.379 0.146 265.522)");
	expect(await search.evaluate((el) => getComputedStyle(el, "::after").content)).toBe("none");

	const footerLink = page.getByRole("contentinfo").getByRole("link", { name: "[en] Category B" });
	await footerLink.hover();
	await expect(footerLink).toHaveCSS("color", "oklch(0.379 0.146 265.522)");
});

test("the page declares the brand's SVG icon, and it loads", async ({ page, request }) => {
	await page.goto("/en");
	const icon = page.locator('link[rel="icon"]');
	await expect(icon).toHaveAttribute("type", "image/svg+xml");
	const href = (await icon.getAttribute("href")) ?? "";
	// Small files are inlined by the build; larger ones are served as assets.
	if (href.startsWith("data:")) {
		expect(href).toMatch(/^data:image\/svg\+xml/);
	} else {
		const response = await request.get(href);
		expect(response.ok()).toBe(true);
		expect(response.headers()["content-type"]).toContain("image/svg+xml");
	}
});

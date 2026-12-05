import { expect, type Page, test } from "@playwright/test";

// The e2e server has no SITE_URL, so absolute URLs use the request's origin.
const origin = "http://localhost:3100";

const canonical = (page: Page) => page.locator('link[rel="canonical"]');
const meta = (page: Page, key: string) =>
	page.locator(`meta[name="${key}"], meta[property="${key}"]`);

async function alternates(page: Page) {
	return page
		.locator('link[rel="alternate"][hreflang]')
		.evaluateAll((links) =>
			links.map((link) => `${link.getAttribute("hreflang")} ${link.getAttribute("href")}`),
		);
}

async function jsonLdTypes(page: Page) {
	const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
	return scripts.map((text) => (JSON.parse(text) as { "@type": string })["@type"]);
}

for (const locale of ["en", "cs"] as const) {
	const other = locale === "en" ? "cs" : "en";

	test.describe(`SEO head (${locale})`, () => {
		test("home: canonical, alternates, description, Open Graph, WebSite + Organization", async ({
			page,
		}) => {
			await page.goto(`/${locale}`);
			await expect(canonical(page)).toHaveAttribute("href", `${origin}/${locale}`);
			expect((await alternates(page)).toSorted()).toEqual(
				[`en ${origin}/en`, `cs ${origin}/cs`, `x-default ${origin}/en`].toSorted(),
			);
			await expect(meta(page, "description")).toHaveAttribute(
				"content",
				`[${locale}] Default description.`,
			);
			await expect(meta(page, "og:url")).toHaveAttribute("content", `${origin}/${locale}`);
			await expect(meta(page, "og:image")).toHaveAttribute(
				"content",
				/\/uploads\/large_share-default\.jpg\?v=\w+$/,
			);
			await expect(meta(page, "twitter:card")).toHaveAttribute("content", "summary_large_image");
			expect(await jsonLdTypes(page)).toEqual(["WebSite", "Organization"]);
		});

		test("category: canonical keeps the page, drops the sort; breadcrumb + item list", async ({
			page,
		}) => {
			await page.goto(`/${locale}/category/category-d?sort=name-desc&page=2`);
			await expect(canonical(page)).toHaveAttribute(
				"href",
				`${origin}/${locale}/category/category-d?page=2`,
			);
			// Later pages have no language alternates: the other language may have fewer pages.
			expect(await alternates(page)).toEqual([]);
			expect(await jsonLdTypes(page)).toEqual(["BreadcrumbList", "ItemList"]);
			const list = JSON.parse(
				(await page.locator('script[type="application/ld+json"]').nth(1).textContent()) ?? "",
			) as { itemListElement: { position: number }[] };
			expect(list.itemListElement[0]?.position).toBe(25);

			await page.goto(`/${locale}/category/category-a`);
			await expect(canonical(page)).toHaveAttribute(
				"href",
				`${origin}/${locale}/category/category-a`,
			);
			expect(await alternates(page)).toContain(`${other} ${origin}/${other}/category/category-a`);
			await expect(meta(page, "description")).toHaveAttribute(
				"content",
				`[${locale}] Placeholder category description.`,
			);
		});

		test("design: CMS SEO overrides, breadcrumb + CreativeWork with offers", async ({ page }) => {
			await page.goto(`/${locale}/design/standard-design-2`);
			await expect(page).toHaveTitle(`[${locale}] SEO title | Gerhat Manufacturing`);
			await expect(meta(page, "description")).toHaveAttribute(
				"content",
				`[${locale}] SEO description.`,
			);
			await expect(meta(page, "og:image")).toHaveAttribute(
				"content",
				/\/uploads\/large_share-proj-2\.jpg\?v=\w+$/,
			);
			await expect(meta(page, "og:type")).toHaveAttribute("content", "article");
			expect(await jsonLdTypes(page)).toEqual(["BreadcrumbList", "CreativeWork"]);
			const work = JSON.parse(
				(await page.locator('script[type="application/ld+json"]').nth(1).textContent()) ?? "",
			) as { offers: { url: string }[] };
			expect(work.offers.map((offer) => offer.url)).toEqual([
				"https://example.com/store/item",
				"https://example.com/printables/item",
			]);
		});

		test("design marked noindex in the CMS: robots noindex, no canonical", async ({ page }) => {
			await page.goto(`/${locale}/design/standard-design-6`);
			await expect(meta(page, "robots")).toHaveAttribute("content", "noindex");
			await expect(canonical(page)).toHaveCount(0);
		});

		test("about, privacy and AI: canonical and both language versions", async ({ page }) => {
			for (const path of ["about", "privacy", "ai-disclosure"]) {
				await page.goto(`/${locale}/${path}`);
				await expect(canonical(page)).toHaveAttribute("href", `${origin}/${locale}/${path}`);
				expect(await alternates(page)).toContain(`${other} ${origin}/${other}/${path}`);
				await expect(meta(page, "description")).toHaveAttribute("content", /\S/);
			}
		});

		test("search: noindex, no canonical", async ({ page }) => {
			await page.goto(`/${locale}/search?q=design`);
			await expect(meta(page, "robots")).toHaveAttribute("content", "noindex");
			await expect(canonical(page)).toHaveCount(0);
		});
	});
}

test("an untranslated design has alternates for its own language only", async ({ page }) => {
	await page.goto("/en/design/standard-design-7");
	expect(await alternates(page)).toEqual([
		`en ${origin}/en/design/standard-design-7`,
		`x-default ${origin}/en/design/standard-design-7`,
	]);
});

test("clicking a link updates the canonical URL and title", async ({ page }) => {
	await page.goto("/en/category/category-a");
	const card = page.getByRole("link", { name: "[en] Standard design 1" }).first();
	await card.click();
	await expect(page).toHaveURL("/en/design/standard-design-1");
	await expect(canonical(page)).toHaveAttribute("href", `${origin}/en/design/standard-design-1`);
	await expect(page).toHaveTitle("[en] Standard design 1 | Gerhat Manufacturing");
	// The page's own structured data replaced the category's.
	expect(await jsonLdTypes(page)).toEqual(["BreadcrumbList", "CreativeWork"]);
});

test("pages are cacheable by the CDN; 404s are not", async ({ request }) => {
	const page = await request.get("/en/category/category-a");
	expect(page.headers()["cache-control"]).toBe(
		"public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
	);
	const missing = await request.get("/en/design/nope");
	expect(missing.status()).toBe(404);
	expect(missing.headers()["cache-control"] ?? "").not.toContain("s-maxage");
});

test("sitemap.xml lists indexable pages with language alternates", async ({ request }) => {
	const response = await request.get("/sitemap.xml");
	expect(response.status()).toBe(200);
	expect(response.headers()["content-type"]).toContain("application/xml");
	const xml = await response.text();
	expect(xml).toContain(`<loc>${origin}/cs/design/standard-design-1</loc>`);
	expect(xml).toContain(
		`<xhtml:link rel="alternate" hreflang="x-default" href="${origin}/en/design/standard-design-1"/>`,
	);
	expect(xml).not.toContain("standard-design-6");
	expect(xml).not.toContain("/search");
});

test("robots.txt points to the sitemap", async ({ request }) => {
	const response = await request.get("/robots.txt");
	expect(response.status()).toBe(200);
	expect(await response.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
});

// Google's favicon crawler reads the home page's icon links and fetches them: they must be
// fixed URLs (not inlined data: URIs) that answer with images, not a locale redirect.
test("the icon links point to fetchable images at fixed root URLs", async ({ page, request }) => {
	await page.goto("/en");
	const hrefs = await page
		.locator('link[rel="icon"], link[rel="apple-touch-icon"]')
		.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
	expect(hrefs.toSorted()).toEqual(["/apple-touch-icon.png", "/favicon.ico", "/favicon.svg"]);
	for (const href of hrefs) {
		const response = await request.get(href ?? "", { maxRedirects: 0 });
		expect(response.status(), href ?? "").toBe(200);
		expect(response.headers()["content-type"], href ?? "").toMatch(/^image\//);
	}
});

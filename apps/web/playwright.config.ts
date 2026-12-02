import { defineConfig, devices } from "@playwright/test";
import { E2E_ANALYTICS_PORT, E2E_REVALIDATE_SECRET, E2E_UMAMI_WEBSITE_ID } from "./e2e/env.ts";
import { MOCK_TOKEN } from "./src/mocks/handlers.ts";

const port = 3100;
const strapiPort = 3101;

export default defineConfig({
	testDir: "./e2e",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${port}`,
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "desktop", use: { ...devices["Desktop Chrome"] } },
		{ name: "mobile", use: { ...devices["Pixel 7"] } },
	],
	// Tests run against the production build, not the dev server.
	// Strapi is replaced by a mock that serves the MSW fixtures (src/mocks).
	webServer: [
		{
			command: "node e2e/strapi-mock.ts",
			url: `http://localhost:${strapiPort}/_health`,
			env: { PORT: String(strapiPort) },
			reuseExistingServer: !process.env.CI,
		},
		{
			command: "node .output/server/index.mjs",
			url: `http://localhost:${port}/en`,
			env: {
				PORT: String(port),
				STRAPI_URL: `http://localhost:${strapiPort}`,
				STRAPI_API_TOKEN: MOCK_TOKEN,
				REVALIDATE_SECRET: E2E_REVALIDATE_SECRET,
			},
			reuseExistingServer: !process.env.CI,
		},
		// The same build with analytics on, for `e2e/analytics.spec.ts` only, so the other specs
		// load no tracker.
		{
			command: "node .output/server/index.mjs",
			url: `http://localhost:${E2E_ANALYTICS_PORT}/en`,
			env: {
				PORT: String(E2E_ANALYTICS_PORT),
				STRAPI_URL: `http://localhost:${strapiPort}`,
				STRAPI_API_TOKEN: MOCK_TOKEN,
				REVALIDATE_SECRET: E2E_REVALIDATE_SECRET,
				UMAMI_WEBSITE_ID: E2E_UMAMI_WEBSITE_ID,
				SITE_URL: `http://localhost:${E2E_ANALYTICS_PORT}`,
			},
			reuseExistingServer: !process.env.CI,
		},
	],
});

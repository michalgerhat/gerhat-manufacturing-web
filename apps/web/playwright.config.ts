import { defineConfig, devices } from "@playwright/test";

const port = 3100;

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
	webServer: {
		command: "node .output/server/index.mjs",
		url: `http://localhost:${port}`,
		env: { PORT: String(port) },
		reuseExistingServer: !process.env.CI,
	},
});

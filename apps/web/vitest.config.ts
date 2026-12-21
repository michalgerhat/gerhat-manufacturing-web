import path from "node:path";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { paraglide } from "./paraglide.config.ts";

// Tests use their own config so the app's server plugins (TanStack Start, Nitro) stay out of them.
export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [paraglide(), tailwindcss(), viteReact()],
	test: {
		projects: [
			{
				extends: true,
				test: {
					name: "unit",
					environment: "node",
					include: ["src/**/*.test.{ts,tsx}"],
				},
			},
			{
				extends: true,
				plugins: [storybookTest({ configDir: path.join(import.meta.dirname, ".storybook") })],
				test: {
					name: "storybook",
					browser: {
						enabled: true,
						headless: true,
						// Reduced motion: stories run in an iframe, where Chromium drops the test page when
						// the lightbox opens with a view transition. The morph is covered by e2e instead.
						provider: playwright({ contextOptions: { reducedMotion: "reduce" } }),
						instances: [{ browser: "chromium" }],
					},
				},
			},
		],
	},
});

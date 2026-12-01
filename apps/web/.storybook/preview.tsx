import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { definePreview } from "@storybook/tanstack-react";
import "../src/styles.css";

export default definePreview({
	addons: [addonA11y(), addonDocs()],
	parameters: {
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		// Accessibility violations fail the story's test instead of only warning.
		a11y: { test: "error" },
	},
});

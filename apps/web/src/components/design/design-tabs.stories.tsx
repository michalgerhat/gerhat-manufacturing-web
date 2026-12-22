import type { CSSProperties } from "react";
import { expect, userEvent, within } from "storybook/test";
import { accentVars } from "#/lib/accent";
import { designPageFixture } from "#/mocks/design";
import preview from "../../../.storybook/preview";
import { DesignTabs } from "./design-tabs";

const design = designPageFixture("en", "tabbed-design");

const meta = preview.meta({
	title: "Design/DesignTabs",
	component: DesignTabs,
	parameters: { layout: "padded" },
	args: { locale: "en", tabs: design.tabs, title: design.title, design: design.slug },
	decorators: [
		(Story) => (
			<div style={design.accent ? (accentVars(design.accent) as CSSProperties) : undefined}>
				<Story />
			</div>
		),
	],
});

/** The panel a tab's button opens. */
const panelOf = (button: HTMLElement) =>
	button.ownerDocument.getElementById(button.getAttribute("aria-controls") ?? "");

/** A row of tabs from `md` up; the first is open, and a click opens another one instead. */
export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const features = canvas.getByRole("tab", { name: "[en] Features" });
		const parts = canvas.getByRole("tab", { name: "[en] Bill of materials" });
		await expect(features).toHaveAttribute("aria-selected", "true");
		await expect(panelOf(parts)).not.toBeVisible();
		await userEvent.click(parts);
		await expect(parts).toHaveAttribute("aria-selected", "true");
		await expect(features).toHaveAttribute("aria-selected", "false");
		await expect(panelOf(parts)).toBeVisible();
		await expect(panelOf(features)).not.toBeVisible();
		await expect(canvas.getByRole("tabpanel", { name: "[en] Bill of materials" })).toBe(
			panelOf(parts),
		);
	},
});

/** The tab of `?tab=build-guide` is open. */
export const Selected = meta.story({
	args: { selected: "build-guide" },
	play: async ({ canvasElement }) => {
		const guide = within(canvasElement).getByRole("tab", { name: "[en] Build guide" });
		await expect(guide).toHaveAttribute("aria-selected", "true");
		await expect(panelOf(guide)).toBeVisible();
	},
});

/** The arrow keys, Home and End move between the tabs and open the one reached. */
export const Keyboard = meta.story({
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const features = canvas.getByRole("tab", { name: "[en] Features" });
		const parts = canvas.getByRole("tab", { name: "[en] Bill of materials" });
		const resources = canvas.getByRole("tab", { name: "[en] Resources" });
		features.focus();
		await userEvent.keyboard("{ArrowRight}");
		await expect(parts).toHaveFocus();
		await expect(parts).toHaveAttribute("aria-selected", "true");
		await expect(panelOf(parts)).toBeVisible();
		await userEvent.keyboard("{End}");
		await expect(resources).toHaveFocus();
		await expect(resources).toHaveAttribute("aria-selected", "true");
		await userEvent.keyboard("{ArrowRight}");
		await expect(features).toHaveFocus();
		await expect(features).toHaveAttribute("aria-selected", "true");
	},
});

/** On phones: sections that open one at a time. */
export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

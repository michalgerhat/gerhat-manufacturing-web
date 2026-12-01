import { expect, within } from "storybook/test";
import { placeholderMarkdown } from "#/mocks/fixtures";
import preview from "../../../.storybook/preview";
import { Markdown } from "./markdown";

const meta = preview.meta({
	title: "UI/Markdown",
	component: Markdown,
	parameters: { layout: "padded" },
	args: { children: placeholderMarkdown("en"), headingLevel: 2 },
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("heading", { level: 3, name: "[en] Heading" }),
		).toBeVisible();
	},
});

export const AllElements = meta.story({
	args: {
		children: [
			"## [en] Heading",
			"",
			"[en] Paragraph with **bold**, *italic*, ~~struck~~, `code` and a [link](https://example.com).",
			"",
			"### [en] Sub-heading",
			"",
			"1. First",
			"2. Second",
			"",
			"> [en] A quotation.",
			"",
			"| [en] Column | [en] Value |",
			"| --- | --- |",
			"| A | 1 |",
			"| B | 2 |",
			"",
			"```",
			"G1 X10 Y10",
			"```",
			"",
			"---",
		].join("\n"),
	},
});

export const Czech = meta.story({
	args: { children: placeholderMarkdown("cs") },
});

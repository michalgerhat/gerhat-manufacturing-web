import { expect, userEvent, waitFor, within } from "storybook/test";
import { suggestFixture } from "#/mocks/search";
import preview from "../../../.storybook/preview";
import { SearchBox } from "./search-box";

const meta = preview.meta({
	title: "Search/SearchBox",
	component: SearchBox,
	parameters: { layout: "padded" },
	args: { locale: "en", className: "max-w-xl" },
});

/** Without suggestions: the results page's plain search form. */
export const PlainForm = meta.story({ args: { defaultQuery: "standard design" } });

export const Suggestions = meta.story({
	args: { suggest: suggestFixture },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox", { name: "Search designs" });
		await userEvent.type(field, "standard");
		const list = await canvas.findByRole("listbox", { name: "Suggestions" });
		await expect(within(list).getAllByRole("option")).toHaveLength(7);
		await expect(within(list).getByRole("option", { name: "Show all results (7)" })).toBeVisible();
		await userEvent.keyboard("{ArrowDown}{ArrowDown}");
		const second = within(list).getAllByRole("option")[1];
		await expect(second).toHaveAttribute("aria-selected", "true");
		await expect(field).toHaveAttribute("aria-activedescendant", second?.id);
		await expect(canvas.getByRole("status")).toHaveTextContent("7 designs found");
	},
});

export const NoResults = meta.story({
	args: { suggest: suggestFixture },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox"), "zzzz");
		await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("No designs found"));
		await expect(canvas.queryAllByRole("option")).toHaveLength(0);
	},
});

export const Czech = meta.story({
	args: { locale: "cs", suggest: suggestFixture },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.type(canvas.getByRole("combobox", { name: "Hledat modely" }), "item 1");
		await expect(
			await canvas.findByRole("option", { name: "Zobrazit všechny výsledky (11)" }),
		).toBeVisible();
		await expect(canvas.getByRole("status")).toHaveTextContent("Nalezeno 11 modelů");
	},
});

/** Clearing the field and typing a new word never brings back the old word's suggestions. */
export const NewWord = meta.story({
	args: { suggest: suggestFixture },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, "halo");
		await canvas.findByRole("option", { name: "[en] Halo design" });
		await userEvent.clear(field);
		await userEvent.type(field, "ite");
		await expect(canvas.queryByRole("option", { name: "[en] Halo design" })).toBeNull();
		await expect(await canvas.findByRole("option", { name: "[en] Item 1" })).toBeVisible();
	},
});

/** Two characters don't suggest anything yet; the third does. */
export const ThreeCharacters = meta.story({
	args: { suggest: suggestFixture },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, "ha");
		// Longer than the debounce: nothing was asked for.
		await new Promise((resolve) => setTimeout(resolve, 400));
		await expect(canvas.queryAllByRole("option")).toHaveLength(0);
		await expect(field).toHaveAttribute("aria-expanded", "false");
		await userEvent.type(field, "l");
		await expect(await canvas.findByRole("option", { name: "[en] Halo design" })).toBeVisible();
	},
});

/** The results page: suggestions float over what follows instead of pushing it down. */
export const Overlay = meta.story({
	args: { suggest: suggestFixture, suggestions: "overlay", defaultQuery: "item" },
	render: (args) => (
		<div>
			<SearchBox {...args} />
			<p className="mt-6 text-ink-muted">Content below the field stays in place.</p>
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole("combobox");
		await userEvent.type(field, " 1");
		await expect(await canvas.findByRole("option", { name: "[en] Item 1" })).toBeVisible();
	},
});

import { expect, userEvent, within } from "storybook/test";
import { suggestFixture } from "#/mocks/search";
import preview from "../../../.storybook/preview";
import { SearchDialog } from "./search-dialog";

const meta = preview.meta({
	title: "Search/SearchDialog",
	component: SearchDialog,
	parameters: { layout: "padded" },
	args: { locale: "en", suggest: suggestFixture },
});

export const Closed = meta.story({});

const openAndType = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
	const canvas = within(canvasElement);
	await userEvent.click(await canvas.findByRole("button", { name: "Search" }));
	const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", {
		name: "Search designs",
	});
	const field = within(dialog).getByRole("combobox", { name: "Search designs" });
	await expect(field).toHaveFocus();
	await userEvent.type(field, "halo");
	await expect(
		await within(dialog).findByRole("option", { name: "[en] Halo design" }),
	).toBeVisible();
};

export const Open = meta.story({ play: openAndType });

export const OpenOnPhone = meta.story({
	play: openAndType,
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

export const OpenCzech = meta.story({
	args: { locale: "cs" },
	play: async ({ canvasElement }) => {
		await userEvent.click(await within(canvasElement).findByRole("button", { name: "Hledat" }));
		const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", {
			name: "Hledat modely",
		});
		await expect(within(dialog).getByRole("button", { name: "Zavřít hledání" })).toBeVisible();
	},
});

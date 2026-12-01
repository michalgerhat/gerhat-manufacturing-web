import { describe, expect, it } from "vitest";
import { buildMenu, type MenuSourceCategory } from "./menu";

const category = (
	documentId: string,
	extra: Partial<MenuSourceCategory> = {},
): MenuSourceCategory => ({
	documentId,
	slug: `slug-${documentId}`,
	order: null,
	showInMenu: true,
	parent: null,
	...extra,
});

describe("buildMenu", () => {
	it("nests children under their top-level parent and drops deeper levels", () => {
		const menu = buildMenu(
			[
				category("a"),
				category("a1", { parent: { documentId: "a" } }),
				category("a1x", { parent: { documentId: "a1" } }),
			],
			new Map([
				["a", "A"],
				["a1", "A1"],
				["a1x", "A1x"],
			]),
			"en",
		);
		expect(menu).toEqual([
			{ slug: "slug-a", name: "A", children: [{ slug: "slug-a1", name: "A1", children: [] }] },
		]);
	});

	it("sorts by order, missing order last, then by localized name", () => {
		const menu = buildMenu(
			[category("x"), category("y", { order: 2 }), category("z", { order: 1 }), category("w")],
			new Map([
				["x", "Chlorophyll"],
				["y", "Y"],
				["z", "Z"],
				["w", "Hrnek"],
			]),
			"cs",
		);
		// Czech collation puts "ch" after "h".
		expect(menu.map((item) => item.name)).toEqual(["Z", "Y", "Hrnek", "Chlorophyll"]);
	});

	it("leaves out hidden and untranslated categories with their children", () => {
		const menu = buildMenu(
			[
				category("hidden", { showInMenu: false }),
				category("hidden-child", { parent: { documentId: "hidden" } }),
				category("untranslated"),
				category("shown"),
				category("shown-untranslated-child", { parent: { documentId: "shown" } }),
			],
			new Map([
				["hidden", "Hidden"],
				["hidden-child", "Hidden child"],
				["shown", "Shown"],
			]),
			"en",
		);
		expect(menu).toEqual([{ slug: "slug-shown", name: "Shown", children: [] }]);
	});

	it("treats a null showInMenu as shown", () => {
		const menu = buildMenu([category("a", { showInMenu: null })], new Map([["a", "A"]]), "en");
		expect(menu).toHaveLength(1);
	});
});

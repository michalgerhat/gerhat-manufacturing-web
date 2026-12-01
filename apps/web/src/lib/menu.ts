/** Category fields the menu needs from the default locale, which owns the shared relations. */
export interface MenuSourceCategory {
	documentId: string;
	slug: string;
	order: number | null;
	showInMenu: boolean | null;
	parent?: { documentId: string } | null;
}

export interface MenuItem {
	slug: string;
	name: string;
	children: MenuItem[];
}

/**
 * Builds the two header levels from the category tree: top-level categories with `showInMenu`,
 * each with its visible children. Structure (parent, order, showInMenu) comes from the default
 * locale; `names` maps documentId → name in the requested locale. Categories without a name in
 * that locale (no published translation) are left out, along with their children.
 * Siblings are sorted by `order` (missing last), then by name.
 */
export function buildMenu(
	categories: MenuSourceCategory[],
	names: ReadonlyMap<string, string>,
	locale: string,
): MenuItem[] {
	const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
	const visible = categories.filter(
		(category) => category.showInMenu !== false && names.has(category.documentId),
	);
	const byOrder = (a: MenuSourceCategory, b: MenuSourceCategory) =>
		(a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) ||
		collator.compare(names.get(a.documentId) ?? "", names.get(b.documentId) ?? "");
	const toItem = (category: MenuSourceCategory, children: MenuItem[]): MenuItem => ({
		slug: category.slug,
		name: names.get(category.documentId) ?? category.slug,
		children,
	});

	return visible
		.filter((category) => !category.parent)
		.toSorted(byOrder)
		.map((top) =>
			toItem(
				top,
				visible
					.filter((child) => child.parent?.documentId === top.documentId)
					.toSorted(byOrder)
					.map((child) => toItem(child, [])),
			),
		);
}

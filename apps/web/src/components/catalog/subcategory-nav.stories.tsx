import preview from "../../../.storybook/preview";
import { SubcategoryNav } from "./subcategory-nav";

const meta = preview.meta({
	title: "Catalog/SubcategoryNav",
	component: SubcategoryNav,
	parameters: { layout: "padded" },
	args: {
		locale: "en",
		subcategories: [
			{ slug: "category-a1", name: "[en] Category A1" },
			{ slug: "category-a2", name: "[en] Category A2" },
			{ slug: "category-d", name: "[en] Category D with a longer name" },
		],
	},
});

export const Default = meta.story({});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

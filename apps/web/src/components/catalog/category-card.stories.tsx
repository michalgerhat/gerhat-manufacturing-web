import { expect, within } from "storybook/test";
import { categoryCardsFixture } from "#/mocks/pages";
import preview from "../../../.storybook/preview";
import { CategoryCard } from "./category-card";

const [category] = categoryCardsFixture("en");
if (!category) throw new Error("fixture has no featured categories");

const meta = preview.meta({
	title: "Catalog/CategoryCard",
	component: CategoryCard,
	args: { locale: "en", category },
	decorators: [
		(Story) => (
			<div style={{ maxWidth: "18rem" }}>
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({
	play: async ({ canvasElement }) => {
		const link = within(canvasElement).getByRole("link", { name: category.name });
		await expect(link).toHaveAttribute("href", `/en/category/${category.slug}`);
	},
});

export const Czech = meta.story({
	args: { locale: "cs", category: categoryCardsFixture("cs")[0] },
});

export const WithoutImage = meta.story({ args: { category: { ...category, image: null } } });

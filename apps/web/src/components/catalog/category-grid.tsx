import type { Locale } from "#/lib/i18n";
import type { CategoryCardData } from "#/server/pages";
import { CategoryCard } from "./category-card";

export interface CategoryGridProps {
	locale: Locale;
	categories: CategoryCardData[];
}

/** Category cards in the same columns as the design listing: 4 on wide screens down to 1. */
export function CategoryGrid({ locale, categories }: CategoryGridProps) {
	return (
		<ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
			{categories.map((category) => (
				<li key={category.slug}>
					<CategoryCard locale={locale} category={category} />
				</li>
			))}
		</ul>
	);
}

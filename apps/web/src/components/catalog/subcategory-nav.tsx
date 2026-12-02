import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";
import type { CategoryLink } from "#/server/catalog";

export interface SubcategoryNavProps {
	locale: Locale;
	subcategories: CategoryLink[];
	/** The navigation's accessible name; "Subcategories" by default. */
	label?: string;
}

/** Links to a category's direct sub-categories, as chips. Renders nothing without any. */
export function SubcategoryNav({ locale, subcategories, label }: SubcategoryNavProps) {
	if (subcategories.length === 0) return null;
	return (
		<nav aria-label={label ?? m.category_subcategories({}, { locale })}>
			<ul className="flex flex-wrap gap-2">
				{subcategories.map((category) => (
					<li key={category.slug}>
						<a
							href={paths.category(locale, category.slug)}
							className="focus-field inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-medium transition-colors hover:border-line-strong hover:bg-surface-muted"
						>
							{category.name}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}

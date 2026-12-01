import { ChevronRightIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface BreadcrumbItem {
	name: string;
	href: string;
}

export interface BreadcrumbsProps {
	locale: Locale;
	/** The trail from the top down; the last item is the current page. */
	items: BreadcrumbItem[];
}

/** Where the page sits in the category tree, with links to each ancestor. */
export function Breadcrumbs({ locale, items }: BreadcrumbsProps) {
	return (
		<nav aria-label={m.breadcrumbs_label({}, { locale })}>
			<ol className="flex flex-wrap items-center gap-x-1 text-sm text-ink-muted">
				{items.map((item, index) => {
					const current = index === items.length - 1;
					return (
						<li key={item.href} className="flex items-center gap-x-1">
							{index > 0 && <ChevronRightIcon size={16} className="shrink-0 text-line-strong" />}
							<a
								href={item.href}
								aria-current={current ? "page" : undefined}
								className="focus-ring inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:text-ink hover:underline aria-[current=page]:font-medium aria-[current=page]:text-ink sm:min-h-8"
							>
								{item.name}
							</a>
						</li>
					);
				})}
			</ol>
		</nav>
	);
}

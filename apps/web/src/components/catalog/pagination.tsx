import { ChevronLeftIcon, ChevronRightIcon } from "#/icons";
import { pageWindow } from "#/lib/catalog";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface PaginationProps {
	locale: Locale;
	page: number;
	pageCount: number;
	/** URL of a page, keeping the rest of the listing's query (e.g. the sort order). */
	href: (page: number) => string;
}

const itemClass =
	"focus-ring inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md px-2 sm:px-3 text-sm font-medium transition-colors";

/**
 * Links to the other pages of a listing. Real links, so crawlers follow them. Renders nothing
 * for a single page.
 */
export function Pagination({ locale, page, pageCount, href }: PaginationProps) {
	if (pageCount <= 1) return null;
	return (
		<nav aria-label={m.pagination_label({}, { locale })}>
			<ul className="flex flex-wrap items-center justify-center gap-1">
				{page > 1 && (
					<li>
						<a href={href(page - 1)} rel="prev" className={cn(itemClass, "hover:bg-surface-muted")}>
							<ChevronLeftIcon size={16} className="rtl:-scale-x-100" />
							{/* Icon only on narrow screens, so the page links fit on one row. */}
							<span className="max-sm:sr-only">{m.pagination_previous({}, { locale })}</span>
						</a>
					</li>
				)}
				{pageWindow(page, pageCount).map((n, index) =>
					n === null ? (
						// biome-ignore lint/suspicious/noArrayIndexKey: gaps have no identity of their own
						<li key={`gap-${index}`} aria-hidden="true" className="px-1 text-ink-muted">
							…
						</li>
					) : (
						<li key={n}>
							<a
								href={href(n)}
								aria-current={n === page ? "page" : undefined}
								aria-label={m.pagination_page({ page: n }, { locale })}
								className={cn(
									itemClass,
									n === page ? "bg-ink text-surface" : "hover:bg-surface-muted",
								)}
							>
								{n}
							</a>
						</li>
					),
				)}
				{page < pageCount && (
					<li>
						<a href={href(page + 1)} rel="next" className={cn(itemClass, "hover:bg-surface-muted")}>
							<span className="max-sm:sr-only">{m.pagination_next({}, { locale })}</span>
							<ChevronRightIcon size={16} className="rtl:-scale-x-100" />
						</a>
					</li>
				)}
			</ul>
		</nav>
	);
}

import type { CSSProperties } from "react";
import logoUrl from "#/assets/brand/gm-logo-thick.svg?url";
import { ChevronRightIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface BreadcrumbItem {
	name: string;
	href: string;
}

export interface BreadcrumbsProps {
	locale: Locale;
	/**
	 * The page's ancestors, from the top down; not the page itself, whose title is right below.
	 * The first is the home page, shown as the brand's logo (named by its `name` for screen
	 * readers), so a category called "Home" doesn't read "Home › Home".
	 */
	items: BreadcrumbItem[];
	className?: string;
}

/**
 * Where the page sits in the category tree, with links to each ancestor. Nothing when the trail
 * is only the home page (a top-level category), which the header's logo links to anyway.
 */
export function Breadcrumbs({ locale, items, className }: BreadcrumbsProps) {
	if (items.length < 2) return null;
	return (
		<nav aria-label={m.breadcrumbs_label({}, { locale })} className={className}>
			<ol className="flex flex-wrap items-center gap-x-1 text-sm text-ink-muted">
				{items.map((item, index) => (
					<li key={item.href} className="flex items-center gap-x-1">
						{index > 0 && <ChevronRightIcon size={16} className="shrink-0 text-line-strong" />}
						<a
							href={item.href}
							aria-label={index === 0 ? item.name : undefined}
							className="focus-ring inline-flex min-h-11 min-w-6 items-center justify-center rounded-sm underline-offset-4 hover:text-ink hover:underline sm:min-h-8"
						>
							{index === 0 ? <LogoMark /> : item.name}
						</a>
					</li>
				))}
			</ol>
		</nav>
	);
}

/**
 * The logo without its lettering (the thick cut, which keeps its lines at this size), as a mask
 * filled with the text colour, so it is muted like the trail and darkens on hover like a link.
 */
function LogoMark() {
	return (
		<span
			aria-hidden="true"
			style={{ "--logo": `url("${logoUrl}")` } as CSSProperties}
			// In forced colours (high contrast) a background is turned into the page's own colour:
			// the logo keeps its own fill, in the system's link colour.
			className="block aspect-[292.56/259.33] h-[1.125rem] bg-current [mask:var(--logo)_center/contain_no-repeat] forced-colors:bg-[LinkText] forced-colors:[forced-color-adjust:none]"
		/>
	);
}

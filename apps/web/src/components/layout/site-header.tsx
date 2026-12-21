import { useLayoutEffect, useRef } from "react";
import { Logotype } from "#/components/brand/logotype";
import type { SuggestionSource } from "#/components/search/search-box";
import { SearchDialog } from "#/components/search/search-dialog";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { isCurrentPath, paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";
import { DesktopNav, navItemClass } from "./desktop-nav";
import { LanguageSwitch } from "./language-switch";
import { MobileNav } from "./mobile-nav";

export interface SiteHeaderProps {
	locale: Locale;
	siteName: string;
	logo?: { url: string; width: number | null; height: number | null } | null;
	menu: MenuItem[];
	currentPath: string;
	/** Category slugs of the current page's branch, top level first (highlights its menu item). */
	activeCategories?: string[];
	languageHrefs: Record<Locale, string>;
	/** Whether the About page exists in this locale (linked beside the language switch). */
	hasAbout?: boolean;
	/** Where the search field gets its suggestions; without one it is a plain search form. */
	suggest?: SuggestionSource;
}

/**
 * Site header: brand, category navigation (dropdowns on desktop, drawer below `lg`), search (an
 * icon opening a search panel), the About link and language.
 */
export function SiteHeader({
	locale,
	siteName,
	logo,
	menu,
	currentPath,
	activeCategories,
	languageHrefs,
	hasAbout = false,
	suggest,
}: SiteHeaderProps) {
	const headerRef = useRef<HTMLElement>(null);
	// Its height (`--site-header`), for what sticks under it.
	useLayoutEffect(() => {
		const header = headerRef.current;
		if (!header) return;
		const root = document.documentElement;
		const observer = new ResizeObserver(([entry]) => {
			const height = entry?.borderBoxSize[0]?.blockSize;
			if (height) root.style.setProperty("--site-header", `${height}px`);
		});
		observer.observe(header);
		return () => {
			observer.disconnect();
			root.style.removeProperty("--site-header");
		};
	}, []);

	return (
		<header
			ref={headerRef}
			className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-sm"
		>
			<div className="page-container flex min-h-16 items-center gap-x-3 gap-y-1 py-2 sm:gap-x-6 lg:max-xl:gap-x-4">
				<a
					href={paths.home(locale)}
					aria-label={m.nav_home({ siteName }, { locale })}
					className="focus-ring -mx-1 inline-flex min-h-11 min-w-0 items-center rounded-md px-1 text-lg font-semibold tracking-tight"
				>
					{logo ? (
						<img
							src={logo.url}
							alt=""
							width={logo.width ?? undefined}
							height={logo.height ?? undefined}
							className="h-8 w-auto"
						/>
					) : (
						<Logotype siteName={siteName} />
					)}
				</a>
				<DesktopNav
					locale={locale}
					menu={menu}
					currentPath={currentPath}
					activeCategories={activeCategories}
					className="hidden flex-1 lg:block"
				/>
				<div className="ms-auto flex shrink-0 items-center gap-1">
					<SearchDialog locale={locale} suggest={suggest} />
					{hasAbout && (
						<a
							href={paths.about(locale)}
							aria-current={isCurrentPath(currentPath, paths.about(locale)) ? "page" : undefined}
							className={cn(navItemClass, "hidden lg:inline-flex")}
						>
							{m.about_link({}, { locale })}
						</a>
					)}
					<LanguageSwitch locale={locale} hrefs={languageHrefs} className="hidden lg:flex" />
					<MobileNav
						locale={locale}
						menu={menu}
						currentPath={currentPath}
						languageHrefs={languageHrefs}
						hasAbout={hasAbout}
						className="lg:hidden"
					/>
				</div>
			</div>
		</header>
	);
}

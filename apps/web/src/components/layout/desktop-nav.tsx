import { NavigationMenu } from "radix-ui";
import { useRef } from "react";
import { ChevronDownIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { isCurrentPath, paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";

export interface DesktopNavProps {
	locale: Locale;
	menu: MenuItem[];
	/** Current pathname, to mark the active link with `aria-current="page"`. */
	currentPath: string;
	className?: string;
}

const itemClass =
	"focus-ring inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium text-ink transition-colors hover:bg-surface-muted data-[state=open]:bg-surface-muted aria-[current=page]:text-accent-strong aria-[current=page]:underline aria-[current=page]:underline-offset-8";

/**
 * Category navigation for wide screens: top-level categories open a dropdown of their children
 * (hover, click or keyboard). Dropdowns are always in the HTML (hidden while closed), so every
 * link is crawlable.
 */
export function DesktopNav({ locale, menu, currentPath, className }: DesktopNavProps) {
	const root = useRef<HTMLElement>(null);
	// Every dropdown stays mounted (forceMount), so a pointer-down in the open one counts as
	// "outside" for each closed one, and their dismiss closes the whole menu before the click
	// reaches the link. Clicks inside the navigation are never outside.
	const keepOpenInsideNav = (event: Event) => {
		if (event.target instanceof Node && root.current?.contains(event.target)) {
			event.preventDefault();
		}
	};

	return (
		<NavigationMenu.Root
			ref={root}
			aria-label={m.nav_primary({}, { locale })}
			className={cn("min-w-0", className)}
			delayDuration={100}
		>
			<NavigationMenu.List className="flex flex-wrap items-center gap-x-1">
				{menu.map((item) => {
					const href = paths.category(locale, item.slug);
					if (item.children.length === 0) {
						return (
							<NavigationMenu.Item key={item.slug}>
								<NavigationMenu.Link
									href={href}
									active={isCurrentPath(currentPath, href)}
									className={itemClass}
								>
									{item.name}
								</NavigationMenu.Link>
							</NavigationMenu.Item>
						);
					}
					const branchActive =
						isCurrentPath(currentPath, href) ||
						item.children.some((child) =>
							isCurrentPath(currentPath, paths.category(locale, child.slug)),
						);
					return (
						<NavigationMenu.Item key={item.slug} className="relative">
							<NavigationMenu.Trigger
								className={cn(itemClass, "group", branchActive && "text-accent-strong")}
							>
								{item.name}
								<ChevronDownIcon
									size={16}
									className="motion-safe:transition-transform group-data-[state=open]:rotate-180"
								/>
							</NavigationMenu.Trigger>
							<NavigationMenu.Content
								forceMount
								onPointerDownOutside={keepOpenInsideNav}
								className="absolute start-0 top-full z-50 mt-2 min-w-56 rounded-card border border-line bg-surface p-2 shadow-popover data-[state=closed]:hidden"
							>
								<ul className="grid gap-0.5">
									<li>
										<NavigationMenu.Link
											href={href}
											active={isCurrentPath(currentPath, href)}
											className={cn(itemClass, "flex w-full font-semibold")}
										>
											{m.nav_all_in_category({ name: item.name }, { locale })}
										</NavigationMenu.Link>
									</li>
									{item.children.map((child) => {
										const childHref = paths.category(locale, child.slug);
										return (
											<li key={child.slug}>
												<NavigationMenu.Link
													href={childHref}
													active={isCurrentPath(currentPath, childHref)}
													className={cn(itemClass, "flex w-full font-normal")}
												>
													{child.name}
												</NavigationMenu.Link>
											</li>
										);
									})}
								</ul>
							</NavigationMenu.Content>
						</NavigationMenu.Item>
					);
				})}
			</NavigationMenu.List>
		</NavigationMenu.Root>
	);
}

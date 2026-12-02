import {
	type CSSProperties,
	type FocusEvent,
	type PointerEvent,
	useId,
	useRef,
	useState,
} from "react";
import { ChevronDownIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { isCurrentPath, paths } from "#/lib/paths";
import { placeWithoutAnchorPositioning, supportsPopover } from "#/lib/popover";
import { m } from "#/paraglide/messages";

export interface DesktopNavProps {
	locale: Locale;
	menu: MenuItem[];
	/** Current pathname, to mark the active link with `aria-current="page"`. */
	currentPath: string;
	/** Category slugs of the current page's branch, top level first. */
	activeCategories?: string[];
	className?: string;
}

export const navItemClass =
	"focus-ring inline-flex min-h-11 items-center rounded-md px-3 text-sm lg:max-xl:px-2 font-medium text-ink transition-colors nav-underline aria-[current=page]:text-accent-strong data-active:text-accent-strong";

/** A dropdown list (native popover) under a header item or picker: square, like the cards. */
export const dropdownListClass =
	"nav-dropdown min-w-48 gap-0.5 border border-line bg-surface p-2 text-ink shadow-popover";

/**
 * A link in a dropdown list: the whole row is the click target, while the hover line (light) and
 * the current item's line (accent) run under the text only. `aria-current` marks the current one.
 */
export const dropdownItemClass =
	"focus-ring flex min-h-11 w-full items-center gap-4 px-3 text-sm text-ink underline decoration-transparent decoration-2 underline-offset-[6px] transition-colors [&:not([aria-current])]:hover:decoration-accent/35 [&[aria-current]]:text-accent-strong [&[aria-current]]:decoration-accent";

/**
 * Category navigation for wide screens. Every category is one link to its page. A category with
 * sub-categories shows them in a native popover while the pointer is over it, or while the link
 * has keyboard focus; a click always goes to the category page. The popover handles Escape and
 * click-outside, and the links are in the HTML (hidden while closed), so crawlers find them.
 * Touch screens use the drawer menu.
 */
export function DesktopNav({
	locale,
	menu,
	currentPath,
	activeCategories = [],
	className,
}: DesktopNavProps) {
	const current = (href: string) => (isCurrentPath(currentPath, href) ? "page" : undefined);
	return (
		<nav aria-label={m.nav_primary({}, { locale })} className={cn("min-w-0", className)}>
			<ul className="flex flex-wrap items-center gap-x-1">
				{menu.map((item) =>
					item.children.length === 0 ? (
						<li key={item.slug}>
							<a
								href={paths.category(locale, item.slug)}
								aria-current={current(paths.category(locale, item.slug))}
								data-active={activeCategories.includes(item.slug) || undefined}
								className={navItemClass}
							>
								{item.name}
							</a>
						</li>
					) : (
						<Dropdown
							key={item.slug}
							locale={locale}
							item={item}
							currentPath={currentPath}
							branchActive={activeCategories.includes(item.slug)}
						/>
					),
				)}
			</ul>
		</nav>
	);
}

function Dropdown({
	locale,
	item,
	currentPath,
	branchActive,
}: {
	locale: Locale;
	item: MenuItem;
	currentPath: string;
	/** The current page is this category or anything below it. */
	branchActive: boolean;
}) {
	const listId = useId();
	const anchorName = `--nav-${item.slug}`;
	const linkRef = useRef<HTMLAnchorElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const [open, setOpen] = useState(false);

	const href = paths.category(locale, item.slug);
	const current = (target: string) => (isCurrentPath(currentPath, target) ? "page" : undefined);

	const show = () => {
		const list = listRef.current;
		if (!list || !supportsPopover() || list.matches(":popover-open")) return;
		list.showPopover({ source: linkRef.current ?? undefined } as ShowPopoverOptions);
	};
	const hide = () => {
		const list = listRef.current;
		if (list && supportsPopover() && list.matches(":popover-open")) list.hidePopover();
	};

	return (
		<li
			style={{ anchorName } as CSSProperties}
			// Hovering the item (the link or its open list) shows the sub-categories; leaving hides them.
			onPointerEnter={(event: PointerEvent) => {
				if (event.pointerType !== "touch" && matchMedia("(hover: hover)").matches) show();
			}}
			onPointerLeave={(event: PointerEvent) => {
				if (event.pointerType !== "touch") hide();
			}}
			// Tabbing out of the item closes its list.
			onBlur={(event: FocusEvent<HTMLLIElement>) => {
				const next = event.relatedTarget;
				if (next instanceof Node && !event.currentTarget.contains(next)) hide();
			}}
		>
			<a
				ref={linkRef}
				href={href}
				aria-current={current(href)}
				aria-controls={listId}
				aria-expanded={open}
				// Keyboard focus shows the list too; Tab then moves into it, Escape closes it.
				onFocus={(event) => {
					// Only when focus arrives from outside: Escape in the list returns focus here, and
					// that must not reopen it.
					const from = event.relatedTarget;
					const inside = from instanceof Node && event.currentTarget.parentElement?.contains(from);
					if (!inside && event.currentTarget.matches(":focus-visible")) show();
				}}
				// Same highlight as the current page, for any page below this category too.
				data-active={branchActive || isCurrentPath(currentPath, href) || undefined}
				className={cn(navItemClass, "group gap-1")}
			>
				{item.name}
				<ChevronDownIcon
					size={16}
					className="motion-safe:transition-transform group-aria-expanded:rotate-180"
				/>
			</a>
			<ul
				ref={listRef}
				id={listId}
				popover="auto"
				style={{ positionAnchor: anchorName } as CSSProperties}
				onToggle={(event) => {
					const opened = (event.nativeEvent as ToggleEvent).newState === "open";
					setOpen(opened);
					const owner = event.currentTarget.parentElement;
					if (opened && owner) placeWithoutAnchorPositioning(event.currentTarget, owner);
				}}
				className={cn(dropdownListClass, "min-w-56")}
			>
				{/* The category page again, so the list works whether or not the visitor saw the link. */}
				<li>
					<a
						href={href}
						aria-current={current(href)}
						className={cn(dropdownItemClass, "font-semibold")}
					>
						{m.nav_all_in_category({ name: item.name }, { locale })}
					</a>
				</li>
				{item.children.map((child) => {
					const childHref = paths.category(locale, child.slug);
					return (
						<li key={child.slug}>
							<a href={childHref} aria-current={current(childHref)} className={dropdownItemClass}>
								{child.name}
							</a>
						</li>
					);
				})}
			</ul>
		</li>
	);
}

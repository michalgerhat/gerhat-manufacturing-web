import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { CloseIcon, MenuIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { isCurrentPath, paths } from "#/lib/paths";
import { supportsPopover } from "#/lib/popover";
import { m } from "#/paraglide/messages";
import { LanguageSwitch } from "./language-switch";

export interface MobileNavProps {
	locale: Locale;
	menu: MenuItem[];
	currentPath: string;
	languageHrefs: Record<Locale, string>;
	/** Adds the About link below the categories. */
	hasAbout?: boolean;
	className?: string;
}

const linkClass =
	"focus-ring flex min-h-11 items-center rounded-md px-3 text-base text-ink transition-colors hover:bg-surface-muted aria-[current=page]:font-semibold aria-[current=page]:text-accent-strong";

/** Menu button and a drawer with the whole category menu, for narrow screens. */
export function MobileNav({
	locale,
	menu,
	currentPath,
	languageHrefs,
	hasAbout = false,
	className,
}: MobileNavProps) {
	const [open, setOpen] = useState(false);
	const current = (href: string) => (isCurrentPath(currentPath, href) ? "page" : undefined);
	const close = () => setOpen(false);
	const contentRef = useRef<HTMLDivElement>(null);

	// The drawer only exists below `lg`; close it if the viewport grows past that (e.g. rotation).
	useEffect(() => {
		if (!open) return;
		const wide = window.matchMedia("(min-width: 64rem)");
		const onChange = () => {
			if (wide.matches) setOpen(false);
		};
		onChange();
		wide.addEventListener("change", onChange);
		return () => wide.removeEventListener("change", onChange);
	}, [open]);

	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger
				className={cn(
					"focus-ring nav-underline inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-ink",
					className,
				)}
			>
				<MenuIcon size={22} />
				{/* Icon only on the narrowest phones; the label is still read out. */}
				<span className="max-[25rem]:sr-only">{m.nav_open_menu({}, { locale })}</span>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 motion-safe:data-[state=closed]:animate-[fade-out_150ms_ease-in] motion-safe:data-[state=open]:animate-[fade-in_200ms_ease-out]" />
				<Dialog.Content
					ref={contentRef}
					aria-describedby={undefined}
					// Escape with the language list open closes only the list, not the drawer.
					onEscapeKeyDown={(event) => {
						const openList = supportsPopover()
							? contentRef.current?.querySelector<HTMLElement>(":popover-open")
							: null;
						if (openList) {
							event.preventDefault();
							openList.hidePopover();
						}
					}}
					className="fixed inset-y-0 end-0 z-50 flex w-[min(22rem,calc(100dvw-3rem))] flex-col bg-surface shadow-popover motion-safe:data-[state=closed]:animate-[drawer-out_150ms_ease-in] motion-safe:data-[state=open]:animate-[drawer-in_200ms_ease-out]"
				>
					<div className="flex min-h-16 items-center justify-between gap-2 border-b border-line ps-4 pe-2">
						<Dialog.Title className="text-base font-semibold">
							{m.nav_open_menu({}, { locale })}
						</Dialog.Title>
						<Dialog.Close
							aria-label={m.nav_close_menu({}, { locale })}
							className="focus-ring inline-flex size-11 items-center justify-center rounded-md text-ink transition-colors hover:text-accent-strong"
						>
							<CloseIcon size={22} />
						</Dialog.Close>
					</div>
					<nav
						aria-label={m.nav_primary({}, { locale })}
						className="flex-1 overflow-y-auto overscroll-contain p-2"
					>
						<ul className="grid gap-1">
							{menu.map((item) => {
								const href = paths.category(locale, item.slug);
								return (
									<li key={item.slug}>
										<a
											href={href}
											aria-current={current(href)}
											onClick={close}
											className={cn(linkClass, "font-medium")}
										>
											{item.name}
										</a>
										{item.children.length > 0 && (
											<ul className="ms-3 grid gap-0.5 border-s border-line ps-2">
												{item.children.map((child) => {
													const childHref = paths.category(locale, child.slug);
													return (
														<li key={child.slug}>
															<a
																href={childHref}
																aria-current={current(childHref)}
																onClick={close}
																className={cn(linkClass, "text-ink-muted")}
															>
																{child.name}
															</a>
														</li>
													);
												})}
											</ul>
										)}
									</li>
								);
							})}
							{hasAbout && (
								<li className="mt-1 border-t border-line pt-1">
									<a
										href={paths.about(locale)}
										aria-current={current(paths.about(locale))}
										onClick={close}
										className={cn(linkClass, "font-medium")}
									>
										{m.about_link({}, { locale })}
									</a>
								</li>
							)}
						</ul>
					</nav>
					<div className="border-t border-line p-2">
						<LanguageSwitch locale={locale} hrefs={languageHrefs} align="start" />
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

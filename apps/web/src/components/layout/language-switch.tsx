import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon, LanguageIcon, TickIcon } from "#/icons";
import { cn } from "#/lib/cn";
import { LOCALES, type Locale, localeCookie } from "#/lib/i18n";
import { placeWithoutAnchorPositioning, supportsPopover } from "#/lib/popover";
import { m } from "#/paraglide/messages";
import { dropdownItemClass, dropdownListClass, navItemClass } from "./desktop-nav";

export interface LanguageSwitchProps {
	locale: Locale;
	/** Where each locale's link goes: the same page in that locale, or its home without a translation. */
	hrefs: Record<Locale, string>;
	/** Which edge of the button the list lines up with: `end` at the header's end, `start` in the drawer. */
	align?: "start" | "end";
	className?: string;
}

/**
 * Language picker: a button showing the page's language, which opens a dropdown of every
 * language (native popover: Escape and click-outside close it; `popovertarget` opens it without
 * JavaScript). Each language is a link and a full page load, so the new document gets its own
 * `lang`. Clicking one stores the choice in the `lang` cookie, which `/` reads.
 */
export function LanguageSwitch({ locale, hrefs, align = "end", className }: LanguageSwitchProps) {
	const id = useId();
	const listId = `${id}-list`;
	const anchorName = `--lang-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
	const [open, setOpen] = useState(false);
	const [hydrated, setHydrated] = useState(false);
	const listRef = useRef<HTMLUListElement>(null);
	useEffect(() => {
		// A click before hydration opens the list natively, without a toggle event React saw: start
		// from the list's real state.
		const list = listRef.current;
		if (list && supportsPopover()) setOpen(list.matches(":popover-open"));
		setHydrated(true);
	}, []);

	return (
		// As wide as the button, so the list lines up with the button, not with the drawer's width.
		<div style={{ anchorName } as CSSProperties} className={cn("flex w-fit", className)}>
			<button
				type="button"
				popoverTarget={listId}
				// The browser derives it from the popover too; stated outright once the toggle state is
				// tracked, so every tool reads it. Before that, the browser's own value stands.
				aria-expanded={hydrated ? open : undefined}
				className={cn(navItemClass, "gap-2")}
			>
				{/* Left out on narrow desktops, where the header row is tight. */}
				<LanguageIcon size={20} className="text-ink-muted lg:max-xl:hidden" />
				<span className="sr-only">{m.language_switch({}, { locale })}: </span>
				{m.language_name({}, { locale })}
				<ChevronDownIcon
					size={16}
					// From the popover's own state, so it also turns for a list opened before hydration.
					className="motion-safe:transition-transform [button:has(+:popover-open)_&]:rotate-180"
				/>
			</button>
			<ul
				ref={listRef}
				id={listId}
				popover="auto"
				aria-label={m.language_switch({}, { locale })}
				style={
					{
						positionAnchor: anchorName,
						positionArea:
							align === "end" ? "block-end span-inline-start" : "block-end span-inline-end",
					} as CSSProperties
				}
				onToggle={(event) => {
					const opened = (event.nativeEvent as ToggleEvent).newState === "open";
					setOpen(opened);
					const owner = event.currentTarget.parentElement;
					if (opened && owner) placeWithoutAnchorPositioning(event.currentTarget, owner, align);
				}}
				className={cn(dropdownListClass, "min-w-40")}
			>
				{LOCALES.map((target) => (
					<li key={target}>
						<a
							href={hrefs[target]}
							hrefLang={target}
							lang={target}
							aria-current={target === locale ? "true" : undefined}
							onClick={() => {
								// biome-ignore lint/suspicious/noDocumentCookie: one preference cookie; the Cookie Store API is not Baseline yet.
								document.cookie = localeCookie(target, location.protocol === "https:");
							}}
							className={cn(dropdownItemClass, "justify-between")}
						>
							{m.language_name({}, { locale: target })}
							{target === locale && <TickIcon size={16} />}
						</a>
					</li>
				))}
			</ul>
		</div>
	);
}

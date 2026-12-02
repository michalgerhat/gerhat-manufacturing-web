import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { navItemClass } from "#/components/layout/desktop-nav";
import { ChevronDownIcon, TickIcon } from "#/icons";
import type { Sort } from "#/lib/catalog";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { placeWithoutAnchorPositioning, supportsPopover } from "#/lib/popover";
import { m } from "#/paraglide/messages";

export interface SortControlProps {
	locale: Locale;
	/** The listing URL without query; sorting always starts again from page 1. */
	action: string;
	sort: Sort | undefined;
}

/**
 * Listing order picker: a button showing the current order, which opens a dropdown styled like
 * the header's category dropdowns (native popover: Escape and click-outside close it). Each order
 * is a link, and the button opens the list declaratively (`popovertarget`), so it works without
 * JavaScript. "Recommended" removes the `sort` param.
 */
export function SortControl({ locale, action, sort }: SortControlProps) {
	const id = useId();
	const labelId = `${id}-label`;
	const buttonId = `${id}-button`;
	const listId = `${id}-list`;
	const anchorName = `--sort-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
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

	const options: { value: Sort | undefined; label: string }[] = [
		{ value: undefined, label: m.sort_default({}, { locale }) },
		{ value: "name-asc", label: m.sort_name_asc({}, { locale }) },
		{ value: "name-desc", label: m.sort_name_desc({}, { locale }) },
	];
	const current = options.find((option) => option.value === sort) ?? options[0];

	return (
		<div className="flex items-center gap-2">
			<span id={labelId} className="text-sm text-ink-muted">
				{m.sort_label({}, { locale })}
			</span>
			<div style={{ anchorName } as CSSProperties}>
				<button
					id={buttonId}
					type="button"
					aria-labelledby={`${labelId} ${buttonId}`}
					popoverTarget={listId}
					// The browser derives it from the popover too; stated outright once the toggle state
					// is tracked, so every tool reads it. Before that, the browser's own value stands.
					aria-expanded={hydrated ? open : undefined}
					// Open: accent text, and an accent underline from `field-underline`.
					className={cn(
						"field-underline inline-flex min-h-11 items-center gap-1 ps-2 pe-1 text-sm font-medium",
						open && "text-accent-strong",
					)}
				>
					{current?.label}
					<ChevronDownIcon
						size={16}
						className={cn(
							"motion-safe:transition-transform",
							open ? "rotate-180 text-accent-strong" : "text-ink-muted",
						)}
					/>
				</button>
				<ul
					ref={listRef}
					id={listId}
					popover="auto"
					aria-label={m.sort_label({}, { locale })}
					style={
						{
							positionAnchor: anchorName,
							positionArea: "block-end span-inline-start",
						} as CSSProperties
					}
					onToggle={(event) => {
						const opened = (event.nativeEvent as ToggleEvent).newState === "open";
						setOpen(opened);
						const owner = event.currentTarget.parentElement;
						if (opened && owner) placeWithoutAnchorPositioning(event.currentTarget, owner, "end");
					}}
					className="nav-dropdown min-w-48 gap-0.5 rounded-card border border-line bg-surface p-2 text-ink shadow-popover"
				>
					{options.map((option) => {
						const selected = option.value === current?.value;
						return (
							<li key={option.value ?? "default"}>
								<a
									href={option.value ? `${action}?sort=${option.value}` : action}
									aria-current={selected ? "true" : undefined}
									className={cn(
										navItemClass,
										"flex w-full justify-between gap-4 font-normal aria-[current=true]:text-accent-strong",
									)}
								>
									{option.label}
									{selected && <TickIcon size={16} />}
								</a>
							</li>
						);
					})}
				</ul>
			</div>
		</div>
	);
}

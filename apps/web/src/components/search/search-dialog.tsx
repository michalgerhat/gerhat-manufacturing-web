import { type PointerEvent, useEffect, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";
import { SearchBox, type SuggestionSource } from "./search-box";

export interface SearchDialogProps {
	locale: Locale;
	suggest?: SuggestionSource;
	className?: string;
}

const triggerClass =
	"focus-ring inline-flex size-11 items-center justify-center rounded-md text-ink transition-colors hover:text-accent-strong";

/** Whether a pointer event happened outside the dialog's box (on its backdrop). */
const outside = (event: PointerEvent<HTMLDialogElement>) => {
	const box = event.currentTarget.getBoundingClientRect();
	return (
		event.clientX < box.left ||
		event.clientX > box.right ||
		event.clientY < box.top ||
		event.clientY > box.bottom
	);
};

/**
 * The header's search: an icon that opens a search panel (native modal `<dialog>`: focus, Escape
 * and an inert page come from the browser). The panel takes the header's place at the top of the
 * screen, with the suggestions below the field; the page isn't dimmed. Before the page's
 * JavaScript runs the icon is a link to the results page, which has its own search form.
 */
export function SearchDialog({ locale, suggest, className }: SearchDialogProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [hydrated, setHydrated] = useState(false);
	// The field is mounted while the dialog is open, so each opening starts empty.
	const [open, setOpen] = useState(false);
	useEffect(() => setHydrated(true), []);

	useEffect(() => {
		if (open) dialog.current?.querySelector("input")?.focus();
	}, [open]);

	// Click-outside without `closedby` (Safari): a press and release both on the backdrop, so a
	// text selection dragged out of the field doesn't close it.
	const pressedOutside = useRef(false);
	const lightDismiss =
		typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);

	const label = m.search_open({}, { locale });

	return (
		<>
			{hydrated ? (
				<button
					type="button"
					aria-label={label}
					aria-haspopup="dialog"
					onClick={() => {
						dialog.current?.showModal();
						setOpen(true);
					}}
					className={cn(triggerClass, className)}
				>
					<SearchIcon size={22} />
				</button>
			) : (
				<a href={paths.search(locale)} aria-label={label} className={cn(triggerClass, className)}>
					<SearchIcon size={22} />
				</a>
			)}
			<dialog
				ref={dialog}
				aria-label={m.search_label({}, { locale })}
				// Clicking the backdrop closes it too, where supported (Escape always does).
				{...{ closedby: "any" }}
				onClose={() => setOpen(false)}
				onPointerDown={(event) => {
					pressedOutside.current = lightDismiss && outside(event);
				}}
				onPointerUp={(event) => {
					if (pressedOutside.current && outside(event)) dialog.current?.close();
				}}
				// Takes the header's place: same height, no dimmed page behind it.
				className="m-0 max-h-dvh w-full max-w-none overflow-y-auto border-b border-line bg-surface p-0 text-ink shadow-popover backdrop:bg-transparent"
			>
				{/* 2.5 + 11 + 2.5 rem/4: as tall as the header row it covers. */}
				<div className="page-container py-2.5">
					<div className="mx-auto flex max-w-3xl items-start gap-2">
						{open && <SearchBox locale={locale} suggest={suggest} className="min-w-0 flex-1" />}
						<button
							type="button"
							aria-label={m.search_close({}, { locale })}
							onClick={() => dialog.current?.close()}
							className={cn(triggerClass, "shrink-0")}
						>
							<CloseIcon size={22} />
						</button>
					</div>
				</div>
			</dialog>
		</>
	);
}

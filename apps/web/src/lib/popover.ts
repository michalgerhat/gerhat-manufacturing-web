/** Helpers for native popover dropdowns (header categories, sort order). */

/**
 * Guards popover calls, so browsers without the Popover API skip them
 * instead of throwing on `showPopover()` or the `:popover-open` selector.
 */
export const supportsPopover = () => Object.hasOwn(HTMLElement.prototype, "popover");

/**
 * Browsers without CSS anchor positioning would centre the popover in the viewport; place it
 * below its item instead (lined up with its start, or its end with `align: "end"`), flipped up or
 * clamped when it doesn't fit.
 */
export function placeWithoutAnchorPositioning(
	list: HTMLElement,
	item: HTMLElement,
	align: "start" | "end" = "start",
) {
	if (CSS.supports("position-area", "block-end")) return;
	const anchor = item.getBoundingClientRect();
	const size = list.getBoundingClientRect();
	const gap = 8;
	let top = anchor.bottom + gap;
	if (top + size.height > innerHeight) top = Math.max(0, anchor.top - gap - size.height);
	const wanted = align === "end" ? anchor.right - size.width : anchor.left;
	const left = Math.min(Math.max(0, wanted), Math.max(0, innerWidth - size.width));
	list.style.top = `${top}px`;
	list.style.left = `${left}px`;
}

import { type RefObject, useEffect, useRef, useState } from "react";

/**
 * Shared by sideways-scrolling rows of items (the design lanes, the gallery's thumbnails): stepping
 * an item at a time with buttons and a mouse wheel, and which edges have more to scroll to.
 */

/**
 * Moves the track one item forwards (1) or back (-1), wrapping around at the ends; the buttons'
 * action. A mouse's sideways wheel (a tilt or thumb wheel, or Shift + wheel) moves it one item per
 * notch too, without wrapping, instead of scrolling a fixed distance that snapping then carries on
 * past the next item. Trackpads still scroll freely.
 */
export function useScrollStep(trackRef: RefObject<HTMLElement | null>): (delta: number) => void {
	// Where a step's smooth scroll is heading. Steps start from there, not from the edge state,
	// which lags the scroll: right after wrapping to the start, "previous" must already wrap back,
	// and quick wheel notches add up item by item.
	const target = useRef<number | null>(null);

	const step = (delta: number, wrap = true) => {
		const track = trackRef.current;
		if (!track) return;
		const max = track.scrollWidth - track.clientWidth;
		const points = snapPoints(track).map((point) => Math.min(max, Math.max(0, point)));
		const from = target.current ?? track.scrollLeft;
		const left =
			delta > 0
				? from < max - 1
					? (points.find((point) => point > from + 1) ?? max)
					: wrap
						? 0
						: max
				: from > 1
					? (points.findLast((point) => point < from - 1) ?? 0)
					: wrap
						? max
						: 0;
		target.current = left;
		track.scrollTo({ left });
	};
	const stepRef = useRef(step);
	stepRef.current = step;

	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		// Where `scrollend` is missing, a pause in scrolling ends the scroll (as in `useSnapTrack`).
		const scrollEnd = "onscrollend" in window;
		let debounce: ReturnType<typeof setTimeout> | undefined;
		const arrive = () => {
			if (!scrollEnd) {
				clearTimeout(debounce);
				debounce = setTimeout(cancel, 120);
			}
			if (target.current !== null && Math.abs(track.scrollLeft - target.current) < 1) {
				target.current = null;
			}
		};
		// The visitor took over (swipe, keys, trackpad), so the step's scroll was cut short.
		const cancel = () => {
			target.current = null;
		};
		let lastNotch = Number.NEGATIVE_INFINITY;
		let lastGlide = Number.NEGATIVE_INFINITY;
		const wheel = (event: WheelEvent) => {
			const sideways = event.deltaX || (event.shiftKey ? event.deltaY : 0);
			// Vertical scrolling moves the page, not the lane: a step under way carries on.
			if (!sideways || track.scrollWidth <= track.clientWidth) return;
			// A wheel moves in notches: whole lines or pages, or (in pixels) the legacy delta in
			// multiples of 120. Trackpads send runs of small movements, which can hit such a value
			// by chance: within a run every event counts as part of the glide.
			const legacy = wheelDelta(event);
			const notch =
				event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
				(legacy !== 0 && legacy % 120 === 0 && event.timeStamp - lastGlide > 200);
			if (!notch) {
				lastGlide = event.timeStamp;
				cancel();
				return;
			}
			event.preventDefault();
			// Some wheels send one notch as a burst of events; a fast spin's notches come further apart.
			if (event.timeStamp - lastNotch < 40) return;
			lastNotch = event.timeStamp;
			stepRef.current(Math.sign(sideways), false);
		};
		const inputs = ["touchstart", "keydown"] as const;
		track.addEventListener("scroll", arrive, { passive: true });
		// However the scroll ended (reached, or redirected by another scroll), the next step starts
		// from where the track is.
		track.addEventListener("scrollend", cancel);
		track.addEventListener("wheel", wheel, { passive: false });
		for (const input of inputs) track.addEventListener(input, cancel, { passive: true });
		return () => {
			track.removeEventListener("scroll", arrive);
			track.removeEventListener("scrollend", cancel);
			track.removeEventListener("wheel", wheel);
			for (const input of inputs) track.removeEventListener(input, cancel);
			clearTimeout(debounce);
		};
	}, [trackRef]);

	return step;
}

/**
 * The sideways part of the legacy `wheelDeltaX`/`wheelDeltaY` (every engine still sends them), in
 * which a wheel notch is 120 whatever the screen's scaling, unlike `deltaX`.
 */
function wheelDelta(event: WheelEvent): number {
	const legacy = event as WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number };
	return (legacy.wheelDeltaX || (event.shiftKey ? legacy.wheelDeltaY : 0)) ?? 0;
}

/**
 * Where the track scrolls to bring each item to its start (its `snap-start` position, after the
 * scroll padding). Items may differ in width (the gallery row's images), so a step goes to the next
 * item's own position rather than a fixed distance.
 */
function snapPoints(track: HTMLElement): number[] {
	const box = track.getBoundingClientRect();
	const padding = Number.parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
	return Array.from(
		track.children,
		(item) => item.getBoundingClientRect().left - box.left + track.scrollLeft - padding,
	);
}

/** How far one button press moves: one item and the gap after it, from one snap point to the next. */
export function itemStep(track: HTMLElement): number {
	// Only the first two items: measuring every item would grow with the row on each wheel notch
	// and scroll frame.
	const first = track.children[0]?.getBoundingClientRect();
	const second = track.children[1]?.getBoundingClientRect();
	if (!first) return 0;
	return second ? second.left - first.left : first.width;
}

/** Which edges of the track have more to scroll to; neither when everything fits. */
export function useScrollEdges(trackRef: RefObject<HTMLElement | null>): {
	start: boolean;
	end: boolean;
} {
	const [edges, setEdges] = useState({ start: false, end: false });
	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		let frame = 0;
		const update = () => {
			frame = 0;
			const max = track.scrollWidth - track.clientWidth;
			const start = track.scrollLeft > 1;
			const end = track.scrollLeft < max - 1;
			setEdges((current) =>
				current.start === start && current.end === end ? current : { start, end },
			);
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		track.addEventListener("scroll", schedule, { passive: true });
		// The items too: they can grow inside a track that keeps its size (a web font loading).
		const observer = new ResizeObserver(schedule);
		observer.observe(track);
		for (const item of track.children) observer.observe(item);
		return () => {
			track.removeEventListener("scroll", schedule);
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [trackRef]);
	return edges;
}

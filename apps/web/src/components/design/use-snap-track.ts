import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

/** The slide nearest the track's scroll position. Slides are positioned relative to the track. */
function nearestSlide(track: HTMLElement): number {
	const slides = [...track.children] as HTMLElement[];
	let nearest = 0;
	let distance = Number.POSITIVE_INFINITY;
	for (const [index, slide] of slides.entries()) {
		const slideDistance = Math.abs(slide.offsetLeft - track.scrollLeft);
		if (slideDistance < distance) {
			nearest = index;
			distance = slideDistance;
		}
	}
	return nearest;
}

const supportsScrollEnd = () => typeof window !== "undefined" && "onscrollend" in window;

export interface SnapTrack {
	/** The slide shown now, or the one being scrolled to after a click. */
	current: number;
	/** Scrolls the track to a slide; smooth unless reduced motion is preferred (CSS decides). */
	goTo: (index: number, behavior?: ScrollBehavior) => void;
}

/**
 * State for a horizontal scroll-snap track whose children are full-width slides: native swiping
 * and keyboard scrolling stay in charge, buttons only start a scroll. `onSettle` runs with the
 * slide the track came to rest on (on `scrollend`, or a debounced `scroll` where it's missing).
 */
export function useSnapTrack(
	trackRef: RefObject<HTMLElement | null>,
	onSettle?: (index: number) => void,
): SnapTrack {
	const [current, setCurrent] = useState(0);
	const pending = useRef<number | null>(null);
	const onSettleRef = useRef(onSettle);
	onSettleRef.current = onSettle;

	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		let frame = 0;
		let debounce: ReturnType<typeof setTimeout> | undefined;

		const settle = () => {
			pending.current = null;
			const index = nearestSlide(track);
			// A video the visitor moved away from stops instead of playing on out of sight.
			for (const [slideIndex, slide] of [...track.children].entries()) {
				if (slideIndex === index) continue;
				for (const video of slide.querySelectorAll("video")) video.pause();
			}
			setCurrent(index);
			onSettleRef.current?.(index);
		};
		const onScroll = () => {
			if (!supportsScrollEnd()) {
				clearTimeout(debounce);
				debounce = setTimeout(settle, 120);
			}
			// While a click's scroll is in flight, the marker already shows its target.
			if (pending.current !== null || frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				setCurrent(nearestSlide(track));
			});
		};

		track.addEventListener("scroll", onScroll, { passive: true });
		if (supportsScrollEnd()) track.addEventListener("scrollend", settle);
		return () => {
			track.removeEventListener("scroll", onScroll);
			track.removeEventListener("scrollend", settle);
			cancelAnimationFrame(frame);
			clearTimeout(debounce);
		};
	}, [trackRef]);

	const goTo = useCallback(
		(index: number, behavior?: ScrollBehavior) => {
			const track = trackRef.current;
			const slide = track?.children[index] as HTMLElement | undefined;
			if (!track || !slide) return;
			setCurrent(index);
			// The browser clamps to the scrollable range, so compare against what it can reach.
			const target = Math.min(slide.offsetLeft, track.scrollWidth - track.clientWidth);
			if (Math.abs(track.scrollLeft - target) < 1) {
				// Already there: no scroll event will follow.
				pending.current = null;
				return;
			}
			pending.current = index;
			track.scrollTo({ left: target, behavior });
		},
		[trackRef],
	);

	return { current, goTo };
}

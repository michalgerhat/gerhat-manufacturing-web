import { type RefObject, useEffect, useRef, useState } from "react";
import { DesignCard } from "#/components/catalog/design-card";
import { Arrows } from "#/components/design/lightbox";
import { useIdle } from "#/components/design/use-idle";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import type { DesignCardData } from "#/server/catalog";

/**
 * Sizes from `md` up, in units of the page's width (`<main>` is the size container; without one,
 * e.g. in Storybook, `cqw` falls back to the viewport):
 * - `--lane-gutter`: the space beside the page column, which the lane scrolls into (mirrors the
 *   `page-container` utility: up to 80rem wide, with `clamp(1rem, 4vw, 2rem)` padding);
 * - `--lane-gap`: the space between cards, as in the listing grids;
 * - `--lane-card`: 3 or 4 whole cards across the page column plus a third of the next one.
 *
 * Set them on the block around the track, which may use them too (the rich lane's panel does).
 */
export const laneVars = cn(
	"md:[--lane-gutter:calc((100cqw-min(100cqw,80rem))/2+clamp(1rem,4vw,2rem))]",
	"md:[--lane-content:calc(100cqw-2*var(--lane-gutter))]",
	"md:[--lane-gap:2.5rem]",
	"md:[--lane-card:calc((var(--lane-content)-3*var(--lane-gap))/3.3)]",
	"lg:[--lane-card:calc((var(--lane-content)-4*var(--lane-gap))/4.3)]",
);

/**
 * The fades cover the track's padding (the space beside the page column, or the gap beside a
 * panel), so a card resting at a snap point never fades.
 */
const fadeClass =
	"pointer-events-none absolute inset-y-0 from-surface to-transparent opacity-0 transition-opacity duration-200 max-md:hidden data-[visible]:opacity-100";
const edgeFadeWidth = "w-[clamp(2rem,var(--lane-gutter),6rem)]";

export interface LaneTrackProps {
	locale: Locale;
	designs: DesignCardData[];
	/** The lane opens the page: its first cover loads with high priority. */
	priority?: boolean;
	/**
	 * A panel (the rich lane's media) at the track's start or end. From `md` up the track then
	 * stops where it is placed on that side instead of running out to the screen's edge, with
	 * `--lane-fade` of space between it and the nearest card; cards scrolling into that space fade
	 * to transparent (showing what lies behind, e.g. the panel's media) rather than passing over
	 * the panel, and are gone once they come to rest.
	 */
	panel?: "start" | "end";
	className?: string;
}

/**
 * A row of design cards. From `md` up it is one line that scrolls sideways out to the edges of
 * the screen (its first card lines up with the page column, or follows a panel), snapping to
 * cards, with the next card peeking in and no scrollbar. A white fade marks each edge with more
 * to scroll to. With a mouse, previous/next buttons move it a card at a time (wrapping at the
 * ends, like the gallery) and fade out while the pointer rests; touch screens swipe; keyboard
 * focus scrolls a card into view. Below `md` it is a grid of the first four: one column on
 * phones, two from 31.25rem (500px).
 *
 * Expects `laneVars` on an ancestor.
 */
export function LaneTrack({ locale, designs, priority = false, panel, className }: LaneTrackProps) {
	const trackRef = useRef<HTMLUListElement>(null);
	const edges = useScrollEdges(trackRef);
	const controls = useIdle();
	const step = useStep(trackRef);
	useFadeOut(trackRef, panel);

	return (
		<div
			className={cn("relative", className)}
			onPointerMove={controls.wake}
			onPointerEnter={controls.wake}
		>
			{/* Out to the screen's edges (only the one away from a panel); the padding puts the cards
			    in the page column, or the fading space beside the panel. */}
			<div
				className={cn(
					"relative",
					panel === "start"
						? "md:-me-(--lane-gutter)"
						: panel === "end"
							? "md:-ms-(--lane-gutter)"
							: "md:-mx-(--lane-gutter)",
				)}
			>
				<ul
					ref={trackRef}
					className={cn(
						"grid gap-y-14 max-sm:gap-y-8 min-[31.25rem]:grid-cols-2 min-[31.25rem]:gap-x-10 md:-my-2 md:flex md:snap-x md:snap-mandatory md:flex-row md:gap-x-(--lane-gap) md:overflow-x-auto md:overscroll-x-contain md:py-2 md:[scrollbar-width:none] motion-safe:md:scroll-smooth",
						// Cards scrolling into the padding beside a panel fade to transparent, into its media.
						panel === "start"
							? "md:scroll-ps-(--lane-fade) md:scroll-pe-(--lane-gutter) md:ps-(--lane-fade) md:pe-(--lane-gutter) md:[mask-image:linear-gradient(to_right,transparent,black_var(--lane-fade))]"
							: panel === "end"
								? "md:scroll-ps-(--lane-gutter) md:scroll-pe-(--lane-fade) md:ps-(--lane-gutter) md:pe-(--lane-fade) md:[mask-image:linear-gradient(to_left,transparent,black_var(--lane-fade))]"
								: "md:scroll-px-(--lane-gutter) md:px-(--lane-gutter)",
					)}
				>
					{designs.map((design, index) => (
						<li
							key={design.slug}
							className="max-md:nth-[n+5]:hidden md:w-(--lane-card) md:shrink-0 md:snap-start"
						>
							<DesignCard
								locale={locale}
								design={design}
								headingLevel={3}
								imageLoading={priority && index === 0 ? "high" : "lazy"}
							/>
						</li>
					))}
				</ul>
				{panel !== "start" && (
					<div
						aria-hidden="true"
						data-visible={edges.start || undefined}
						className={cn(fadeClass, edgeFadeWidth, "start-0 bg-linear-to-r")}
					/>
				)}
				{panel !== "end" && (
					<div
						aria-hidden="true"
						data-visible={edges.end || undefined}
						className={cn(fadeClass, edgeFadeWidth, "end-0 bg-linear-to-l")}
					/>
				)}
			</div>
			{(edges.start || edges.end) && (
				<Arrows
					locale={locale}
					awake={controls.awake}
					onStep={step}
					labels={{
						previous: m.lane_previous({}, { locale }),
						next: m.lane_next({}, { locale }),
					}}
					// Over the middle of the square covers, at the page column's edges, or on the side of a
					// panel at the nearest card's edge.
					className={cn(
						"top-[calc(var(--lane-card)*0.5)] max-md:hidden!",
						panel === "start"
							? "start-[calc(var(--lane-fade)-0.75rem)] -end-3"
							: panel === "end"
								? "-start-3 end-[calc(var(--lane-fade)-0.75rem)]"
								: "-inset-x-3",
					)}
				/>
			)}
		</div>
	);
}

/**
 * Moves the track one card forwards (1) or back (-1), wrapping around at the ends; the buttons'
 * action. A mouse's sideways wheel (a tilt or thumb wheel, or Shift + wheel) moves it one card per
 * notch too, without wrapping, instead of scrolling a fixed distance that snapping then carries on
 * past the next card. Trackpads still scroll freely.
 */
function useStep(trackRef: RefObject<HTMLElement | null>): (delta: number) => void {
	// Where a step's smooth scroll is heading. Steps start from there, not from the edge state,
	// which lags the scroll: right after wrapping to the start, "previous" must already wrap back,
	// and quick wheel notches add up card by card.
	const target = useRef<number | null>(null);

	const step = (delta: number, wrap = true) => {
		const track = trackRef.current;
		if (!track) return;
		const max = track.scrollWidth - track.clientWidth;
		const page = cardStep(track);
		const from = target.current ?? track.scrollLeft;
		const left =
			delta > 0
				? from < max - 1
					? Math.min(max, from + page)
					: wrap
						? 0
						: max
				: from > 1
					? Math.max(0, from - page)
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
		const arrive = () => {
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
		track.addEventListener("wheel", wheel, { passive: false });
		for (const input of inputs) track.addEventListener(input, cancel, { passive: true });
		return () => {
			track.removeEventListener("scroll", arrive);
			track.removeEventListener("wheel", wheel);
			for (const input of inputs) track.removeEventListener(input, cancel);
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

/** How far one button press moves: one card and the gap after it, from one snap point to the next. */
function cardStep(track: HTMLElement): number {
	// Only the first two cards: measuring every card would grow with the lane on each wheel notch
	// and scroll frame.
	const first = track.children[0]?.getBoundingClientRect();
	const second = track.children[1]?.getBoundingClientRect();
	if (!first) return 0;
	return second ? second.left - first.left : first.width;
}

/**
 * Beside a panel: fades each card out by its own opacity as it moves past the edge of the
 * card area towards the panel, so it is fully gone one step further (no faded piece left over,
 * neither of a card that scrolled away nor of one waiting to come in). The track's mask still
 * softens the edge it is cut at on the way.
 */
function useFadeOut(trackRef: RefObject<HTMLElement | null>, panel: "start" | "end" | undefined) {
	useEffect(() => {
		const track = trackRef.current;
		if (!panel || !track) return;
		let frame = 0;
		const update = () => {
			frame = 0;
			const box = track.getBoundingClientRect();
			const style = getComputedStyle(track);
			// The card area's edge on the panel's side, and one step: a card and the gap after it.
			const edge =
				panel === "start"
					? box.left + (Number.parseFloat(style.scrollPaddingInlineStart) || 0)
					: box.right - (Number.parseFloat(style.scrollPaddingInlineEnd) || 0);
			const distance = cardStep(track) || 1;
			for (const card of track.children) {
				if (!(card instanceof HTMLElement)) continue;
				const rect = card.getBoundingClientRect();
				const past = panel === "start" ? edge - rect.left : rect.right - edge;
				const opacity = past <= 1 ? 1 : Math.max(0, 1 - past / distance);
				card.style.opacity = opacity === 1 ? "" : opacity.toFixed(3);
				// Mostly gone over the panel: a click there is meant for the panel, not a hidden card.
				card.style.pointerEvents = opacity < 0.5 ? "none" : "";
			}
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		track.addEventListener("scroll", schedule, { passive: true });
		const observer = new ResizeObserver(schedule);
		observer.observe(track);
		return () => {
			track.removeEventListener("scroll", schedule);
			observer.disconnect();
			cancelAnimationFrame(frame);
			for (const card of track.children) {
				if (!(card instanceof HTMLElement)) continue;
				card.style.opacity = "";
				card.style.pointerEvents = "";
			}
		};
	}, [trackRef, panel]);
}

/** Which edges of the track have more to scroll to; neither when everything fits. */
function useScrollEdges(trackRef: RefObject<HTMLElement | null>): { start: boolean; end: boolean } {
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
		const observer = new ResizeObserver(schedule);
		observer.observe(track);
		return () => {
			track.removeEventListener("scroll", schedule);
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [trackRef]);
	return edges;
}

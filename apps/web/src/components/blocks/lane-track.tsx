import { type RefObject, useEffect, useRef, useState } from "react";
import { DesignCard } from "#/components/catalog/design-card";
import { Arrows } from "#/components/design/lightbox";
import { useIdle } from "#/components/design/use-idle";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import type { DesignCardData } from "#/server/catalog";

/**
 * Sizes from `sm` up, in units of the page's width (`<main>` is the size container; without one,
 * e.g. in Storybook, `cqw` falls back to the viewport):
 * - `--lane-gutter`: the space beside the page column, which the lane scrolls into (mirrors the
 *   `page-container` utility: up to 80rem wide, with `clamp(1rem, 4vw, 2rem)` padding);
 * - `--lane-gap`: the space between cards, as in the listing grids;
 * - `--lane-card`: 2, 3 or 4 whole cards across the page column plus a third of the next one.
 *
 * Set them on the block around the track, which may use them too (the rich lane's panel does).
 */
export const laneVars = cn(
	"sm:[--lane-gutter:calc((100cqw-min(100cqw,80rem))/2+clamp(1rem,4vw,2rem))]",
	"sm:[--lane-content:calc(100cqw-2*var(--lane-gutter))]",
	"sm:[--lane-gap:2.5rem]",
	"sm:[--lane-card:calc((var(--lane-content)-2*var(--lane-gap))/2.3)]",
	"md:[--lane-card:calc((var(--lane-content)-3*var(--lane-gap))/3.3)]",
	"lg:[--lane-card:calc((var(--lane-content)-4*var(--lane-gap))/4.3)]",
);

/** The fades cover the space beside the page column, so cards inside it never fade. */
const fadeClass =
	"pointer-events-none absolute inset-y-0 w-[clamp(2rem,var(--lane-gutter),6rem)] from-surface to-transparent opacity-0 transition-opacity duration-200 max-sm:hidden data-[visible]:opacity-100";

export interface LaneTrackProps {
	locale: Locale;
	designs: DesignCardData[];
	/** The lane opens the page: its first cover loads with high priority. */
	priority?: boolean;
	/**
	 * From `sm` up, an empty space `--lane-lead` wide before the first card, which the track
	 * starts at and scrolls away (the rich lane's panel sits behind it).
	 */
	lead?: boolean;
	/** The scrolling list, for a block that follows its scroll position. */
	trackRef?: RefObject<HTMLUListElement | null>;
	className?: string;
}

/**
 * A row of design cards. From `sm` up it is one line that scrolls sideways out to the edges of
 * the screen (its first card, or the `lead` space, lines up with the page column), snapping to
 * cards, with the next card peeking in and no scrollbar. A white fade marks each edge with more
 * to scroll to. With a mouse, previous/next buttons move it a screenful at a time (wrapping at the
 * ends, like the gallery) and fade out while the pointer rests; touch screens swipe; keyboard
 * focus scrolls a card into view. On phones it is a column of the first four.
 *
 * Expects `laneVars` on an ancestor.
 */
export function LaneTrack({
	locale,
	designs,
	priority = false,
	lead = false,
	trackRef: outerRef,
	className,
}: LaneTrackProps) {
	const ownRef = useRef<HTMLUListElement>(null);
	const trackRef = outerRef ?? ownRef;
	const edges = useScrollEdges(trackRef);
	const controls = useIdle();
	const step = useStep(trackRef);

	return (
		<div
			className={cn("relative", className)}
			onPointerMove={controls.wake}
			onPointerEnter={controls.wake}
		>
			{/* Out to the screen's edges; the padding puts the first card in the page column. */}
			<div className="relative sm:-mx-(--lane-gutter)">
				<ul
					ref={trackRef}
					className="flex flex-col gap-y-14 sm:-my-2 sm:snap-x sm:snap-mandatory sm:flex-row sm:gap-x-(--lane-gap) sm:overflow-x-auto sm:overscroll-x-contain sm:scroll-px-(--lane-gutter) sm:px-(--lane-gutter) sm:py-2 sm:[scrollbar-width:none] motion-safe:sm:scroll-smooth"
				>
					{lead && (
						// A snap point of its own, so the track can come back to the start.
						<li
							aria-hidden="true"
							className="shrink-0 snap-start max-sm:hidden sm:w-(--lane-lead)"
						/>
					)}
					{designs.map((design, index) => (
						<li
							key={design.slug}
							className={cn(
								"sm:w-(--lane-card) sm:shrink-0 sm:snap-start",
								// Phones show the first four (the hidden lead counts as a child).
								lead ? "max-sm:nth-[n+6]:hidden" : "max-sm:nth-[n+5]:hidden",
							)}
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
				<div
					aria-hidden="true"
					data-visible={edges.start || undefined}
					className={cn(fadeClass, "start-0 bg-linear-to-r")}
				/>
				<div
					aria-hidden="true"
					data-visible={edges.end || undefined}
					className={cn(fadeClass, "end-0 bg-linear-to-l")}
				/>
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
					// At the page column's edges, over the middle of the square covers.
					className="-inset-x-3 top-[calc(var(--lane-card)*0.5)] max-sm:hidden!"
				/>
			)}
		</div>
	);
}

/** Moves the track a screenful forwards (1) or back (-1), wrapping around at the ends. */
function useStep(trackRef: RefObject<HTMLElement | null>): (delta: number) => void {
	// Where a button's smooth scroll is heading. Steps start from there, not from the edge state,
	// which lags the scroll: right after wrapping to the start, "previous" must already wrap back.
	const target = useRef<number | null>(null);
	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		const arrive = () => {
			if (target.current !== null && Math.abs(track.scrollLeft - target.current) < 1) {
				target.current = null;
			}
		};
		// The visitor took over (wheel, swipe, keys), so the button's scroll was cut short.
		const cancel = () => {
			target.current = null;
		};
		const inputs = ["wheel", "touchstart", "keydown"] as const;
		track.addEventListener("scroll", arrive, { passive: true });
		for (const input of inputs) track.addEventListener(input, cancel, { passive: true });
		return () => {
			track.removeEventListener("scroll", arrive);
			for (const input of inputs) track.removeEventListener(input, cancel);
		};
	}, [trackRef]);

	return (delta: number) => {
		const track = trackRef.current;
		if (!track) return;
		const max = track.scrollWidth - track.clientWidth;
		const page = pageWidth(track);
		const from = target.current ?? track.scrollLeft;
		const left =
			delta > 0
				? from < max - 1
					? Math.min(max, from + page)
					: 0
				: from > 1
					? Math.max(0, from - page)
					: max;
		target.current = left;
		track.scrollTo({ left });
	};
}

/**
 * How far one button press moves: from the first item in the page column to the first one cut
 * off at its end, so the next screenful starts with the card that was peeking in.
 */
function pageWidth(track: HTMLElement): number {
	const gutter = Number.parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
	const box = track.getBoundingClientRect();
	const start = box.left + gutter;
	const end = box.right - gutter;
	const items = [...track.children].map((item) => item.getBoundingClientRect());
	const first = items.find((item) => item.left >= start - 1);
	const cut = items.find((item) => item.right > end + 1);
	return first && cut && cut.left > first.left ? cut.left - first.left : end - start;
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

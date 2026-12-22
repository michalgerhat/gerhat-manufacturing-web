import { type RefObject, useEffect, useRef } from "react";
import { DesignCard } from "#/components/catalog/design-card";
import { Arrows } from "#/components/design/lightbox";
import { useIdle } from "#/components/design/use-idle";
import { itemStep, useScrollEdges, useScrollStep } from "#/components/design/use-scroll-row";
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
	/** The cards' heading level: under the lane's own heading, or in its place without one. */
	cardHeadingLevel?: 2 | 3;
	/**
	 * Too few cards to fill the line sit in its middle (under a centred heading) instead of at its
	 * start; below `md` a lone card stands in the middle of the two columns. A full line scrolls as
	 * usual.
	 */
	centered?: boolean;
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
export function LaneTrack({
	locale,
	designs,
	priority = false,
	panel,
	cardHeadingLevel = 3,
	centered = false,
	className,
}: LaneTrackProps) {
	const trackRef = useRef<HTMLUListElement>(null);
	const edges = useScrollEdges(trackRef);
	const controls = useIdle();
	const step = useScrollStep(trackRef);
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
							className={cn(
								"max-md:nth-[n+5]:hidden md:w-(--lane-card) md:shrink-0 md:snap-start",
								// Auto margins take only the space left over, so a full line still scrolls from
								// its start (unlike centring the whole flex line).
								centered && "md:first:ms-auto md:last:me-auto",
								centered &&
									"min-[31.25rem]:max-md:only:col-span-2 min-[31.25rem]:max-md:only:w-[calc((100%-2.5rem)/2)] min-[31.25rem]:max-md:only:justify-self-center",
							)}
						>
							<DesignCard
								locale={locale}
								design={design}
								headingLevel={cardHeadingLevel}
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
			const distance = itemStep(track) || 1;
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

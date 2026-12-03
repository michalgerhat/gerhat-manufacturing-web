import { type RefObject, useEffect, useId, useRef } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { blockHeadingClass } from "./block-section";
import { LaneTrack, laneVars } from "./lane-track";

export type RichDesignLaneBlockData = Extract<Block, { type: "rich-design-lane" }>;

export interface RichDesignLaneBlockProps {
	locale: Locale;
	block: RichDesignLaneBlockData;
	/** The lane opens the page: its media and first cover load with high priority. */
	priority?: boolean;
}

/** The panel's fixed width from `sm` up; the track starts with an empty space as wide. */
const leadVars = "sm:[--lane-lead:18rem] lg:[--lane-lead:24rem]";

/** The image covers the panel's height, so it is often wider than the panel. */
const MEDIA_SIZES = "(min-width: 64rem) 40rem, (min-width: 40rem) 30rem, 100vw";

/**
 * A design lane with a panel in front: the heading and text over the owner's image or video.
 * From `sm` up the panel sits at the page column's start, a fixed width and the lane's full
 * height (the media cropped to fill it), fading into white on its right, and the cards start
 * beside it. As the lane scrolls, the cards move over the panel and it fades away; it comes back
 * at the start. The lane scrolls and pages like a plain one (`LaneTrack`). On phones the panel
 * is a banner above the column of cards.
 */
export function RichDesignLaneBlock({ locale, block, priority = false }: RichDesignLaneBlockProps) {
	const id = useId();
	const trackRef = useRef<HTMLUListElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	useFadeOnScroll(trackRef, panelRef);
	const { media } = block;

	return (
		<section
			aria-labelledby={id}
			className={cn(laneVars, leadVars, "grid gap-y-8 sm:grid-cols-1 sm:grid-rows-1")}
		>
			<div
				ref={panelRef}
				className={cn(
					"relative isolate flex flex-col overflow-hidden sm:col-start-1 sm:row-start-1 sm:w-(--lane-lead) sm:opacity-[var(--panel-opacity,1)]",
					// From `sm` up the text keeps clear of the previous button and the white fade. Percentages
					// would be of the whole lane, so the end padding is a share of the panel's width.
					media
						? "min-h-64 justify-end p-6 text-white sm:ps-12 sm:pe-[calc(var(--lane-lead)*0.25)]"
						: "justify-start sm:ps-12 sm:pe-6",
				)}
			>
				{media && (
					<>
						<PanelMedia media={media} priority={priority} />
						{/* Dark at the bottom, behind the text… */}
						<div
							aria-hidden="true"
							className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/30 via-50% to-transparent"
						/>
						{/* …and into the page's white at the right, where the cards start. */}
						<div
							aria-hidden="true"
							className="absolute inset-0 -z-10 bg-linear-to-r from-transparent from-60% to-surface max-sm:hidden"
						/>
					</>
				)}
				<h2 id={id} className={blockHeadingClass}>
					{block.heading}
				</h2>
				{block.text && (
					<p
						className={cn(
							"mt-3 text-pretty whitespace-pre-line",
							media ? "text-white/90" : "text-ink-muted",
						)}
					>
						{block.text}
					</p>
				)}
			</div>
			<LaneTrack
				locale={locale}
				designs={block.designs}
				// A background video has no poster to prioritise, so the first cover is the likely LCP.
				priority={priority && media?.type !== "image"}
				lead
				trackRef={trackRef}
				className="sm:col-start-1 sm:row-start-1"
			/>
		</section>
	);
}

/** The image or video behind the panel, cropped to cover it. Videos play muted, on a loop. */
function PanelMedia({ media, priority }: { media: GalleryItem; priority: boolean }) {
	const className = "absolute inset-0 -z-20 size-full object-cover";
	if (media.type === "image") {
		return (
			<CmsImage
				image={media.image}
				sizes={MEDIA_SIZES}
				loading={priority ? "high" : "lazy"}
				className={cn(className, "bg-surface-muted")}
			/>
		);
	}
	return <BackgroundVideo src={media.src} mime={media.mime} className={className} />;
}

/**
 * A silent, looping background video without controls, hidden from assistive technology (it
 * only decorates the panel). It plays only when the visitor doesn't ask for reduced motion,
 * which is also why it isn't `autoPlay`: the server can't know.
 */
function BackgroundVideo({
	src,
	mime,
	className,
}: {
	src: string;
	mime: string;
	className: string;
}) {
	const ref = useRef<HTMLVideoElement>(null);
	useEffect(() => {
		const video = ref.current;
		if (!video) return;
		// React doesn't always set `muted` when hydrating, and browsers only autoplay muted videos.
		video.muted = true;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		const sync = () => {
			if (reduce.matches) video.pause();
			else video.play().catch(() => {});
		};
		sync();
		reduce.addEventListener("change", sync);
		return () => reduce.removeEventListener("change", sync);
	}, []);
	return (
		<video
			ref={ref}
			muted
			loop
			playsInline
			preload="metadata"
			aria-hidden="true"
			tabIndex={-1}
			className={className}
		>
			<source src={src} type={mime} />
		</video>
	);
}

/**
 * Fades the panel out as the track scrolls over it: fully visible at the start, gone once the
 * track has moved by the panel's width. Sets `--panel-opacity` on the panel each frame, without
 * re-rendering.
 */
function useFadeOnScroll(
	trackRef: RefObject<HTMLElement | null>,
	panelRef: RefObject<HTMLElement | null>,
) {
	useEffect(() => {
		const track = trackRef.current;
		const panel = panelRef.current;
		if (!track || !panel) return;
		let frame = 0;
		const update = () => {
			frame = 0;
			const distance = panel.offsetWidth || 1;
			const opacity = Math.max(0, 1 - Math.abs(track.scrollLeft) / distance);
			panel.style.setProperty("--panel-opacity", opacity.toFixed(3));
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		track.addEventListener("scroll", schedule, { passive: true });
		// The panel's width changes with the breakpoint, and a resize can move the track.
		const observer = new ResizeObserver(schedule);
		observer.observe(track);
		observer.observe(panel);
		return () => {
			track.removeEventListener("scroll", schedule);
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [trackRef, panelRef]);
}

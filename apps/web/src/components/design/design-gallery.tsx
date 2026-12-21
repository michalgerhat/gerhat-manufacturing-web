import { useEffect, useRef, useState } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { ExpandIcon, PlayIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { containedSizes, type GalleryItem, type SizeRule } from "#/lib/media";
import { m } from "#/paraglide/messages";
import {
	Arrows,
	GalleryVideo,
	galleryAlts,
	Lightbox,
	type LightboxHandle,
	trackClass,
} from "./lightbox";
import { useIdle } from "./use-idle";
import { useScrollEdges, useScrollStep } from "./use-scroll-row";
import { useSnapTrack } from "./use-snap-track";

/** The stage's aspect ratio (`aspect-4/3`) and widths, for picking each image's `srcset` file. */
const STAGE_RATIO = 4 / 3;
const STAGE_SIZES: readonly SizeRule[] = [
	{ media: "(min-width: 80rem)", width: 44, unit: "rem" },
	{ media: "(min-width: 64rem)", width: 55, unit: "vw" },
	{ width: 92, unit: "vw" },
];

export interface DesignGalleryProps {
	locale: Locale;
	/** The design's title, for the gallery's and the lightbox's accessible names. */
	title: string;
	items: GalleryItem[];
	/** Whether the gallery is in the first screenful: its first image then loads with high priority. */
	aboveFold?: boolean;
	/** How wide the stage is shown, for picking each image's file; by default the design page's. */
	stageSizes?: readonly SizeRule[];
}

/**
 * The design's images and videos: a swipeable scroll-snap carousel with thumbnails, and the
 * full-screen `Lightbox` for images. With a mouse, previous/next arrows
 * show while the pointer moves and fade out when it rests; touch screens swipe and get no
 * arrows. Without JavaScript the carousel still scrolls and snaps.
 */
export function DesignGallery({
	locale,
	title,
	items,
	aboveFold = true,
	stageSizes = STAGE_SIZES,
}: DesignGalleryProps) {
	const trackRef = useRef<HTMLDivElement>(null);
	const lightboxRef = useRef<LightboxHandle>(null);
	const [status, setStatus] = useState("");
	const settled = useRef(0);
	const count = items.length;

	const stage = useSnapTrack(trackRef, (index) => {
		// Announce only a change the visitor made, never the initial position.
		if (index === settled.current) return;
		settled.current = index;
		const status = items[index]?.type === "video" ? m.gallery_status_video : m.gallery_status;
		setStatus(status({ index: index + 1, count }, { locale }));
	});
	const stageControls = useIdle();

	if (count === 0) return null;
	const multiple = count > 1;
	const alts = galleryAlts(items, title, locale);
	// Previous/next wrap around, so they never disable and drop focus.
	const step = (delta: number) => stage.goTo((stage.current + delta + count) % count);

	const openLightbox = (index: number) => lightboxRef.current?.open(index);

	const onLightboxClose = (index: number) => {
		stage.goTo(index, "instant");
		// The browser returns focus to the button that opened the lightbox. After browsing to
		// another item that button is off-screen in the track, so focus what is shown instead:
		// the image's button, the video, or else the track.
		const slide = trackRef.current?.querySelectorAll<HTMLElement>("[data-slide]")[index];
		const target =
			slide?.querySelector<HTMLElement>("button, video") ?? trackRef.current ?? undefined;
		target?.focus({ preventScroll: true });
	};

	const slideLabel = (index: number) => m.gallery_slide({ index: index + 1, count }, { locale });

	return (
		<section
			aria-roledescription="carousel"
			aria-label={m.gallery_label({ title }, { locale })}
			className="min-w-0"
		>
			<div
				className="relative"
				onPointerMove={stageControls.wake}
				onPointerEnter={stageControls.wake}
			>
				{/* biome-ignore lint/a11y/useSemanticElements: carousel track and slides are groups, not form fieldsets */}
				<div
					ref={trackRef}
					// Focusable so keyboard users can scroll it; named so they know what it is.
					// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region must be focusable
					tabIndex={0}
					role="group"
					aria-label={m.gallery_slides({}, { locale })}
					className={trackClass}
				>
					{items.map((item, index) => (
						// biome-ignore lint/a11y/useSemanticElements: carousel track and slides are groups, not form fieldsets
						<div
							key={item.id}
							data-slide
							role="group"
							aria-roledescription="slide"
							aria-label={slideLabel(index)}
							className="flex aspect-4/3 w-full shrink-0 snap-center items-center justify-center bg-surface-muted"
						>
							{item.type === "image" ? (
								<button
									type="button"
									onClick={() => openLightbox(index)}
									aria-label={m.gallery_open({ index: index + 1 }, { locale })}
									className="group/open relative size-full cursor-zoom-in outline-none"
								>
									<CmsImage
										image={item.image}
										alt={alts[index]}
										sizes={containedSizes(item.image, STAGE_RATIO, stageSizes)}
										loading={index === 0 && aboveFold ? "high" : "lazy"}
										className="size-full object-contain"
									/>
									<span className="pointer-events-none absolute end-3 bottom-3 inline-flex size-9 items-center justify-center rounded-full bg-surface/85 text-ink opacity-0 shadow-popover transition-opacity group-hover/open:opacity-100 group-focus-visible/open:opacity-100">
										<ExpandIcon size={18} />
									</span>
								</button>
							) : (
								<GalleryVideo item={item} index={index} locale={locale} />
							)}
						</div>
					))}
				</div>

				{multiple && (
					<Arrows locale={locale} awake={stageControls.awake} onStep={step} className="inset-x-3" />
				)}
			</div>

			<p role="status" aria-live="polite" className="sr-only">
				{status}
			</p>

			{multiple && (
				<Thumbnails
					locale={locale}
					items={items}
					current={stage.current}
					onSelect={(index) => stage.goTo(index)}
				/>
			)}

			<Lightbox
				ref={lightboxRef}
				locale={locale}
				title={title}
				items={items}
				sourceFor={(index) =>
					trackRef.current?.querySelectorAll("[data-slide]")[index]?.querySelector("img") ?? null
				}
				onClose={onLightboxClose}
			/>
		</section>
	);
}

const fadeClass =
	"pointer-events-none absolute inset-y-0 w-8 pointer-fine:w-10 from-surface to-transparent opacity-0 transition-opacity duration-200 data-[visible]:opacity-100";

/**
 * The row of thumbnails, which behaves like a design lane: when they don't fit it scrolls sideways
 * without a scrollbar, snapping to thumbnails, with a white fade at each edge with more to scroll
 * to. With a mouse, small previous/next buttons move it a thumbnail at a time (wrapping at the
 * ends) and fade out while the pointer rests; touch screens swipe. The current thumbnail scrolls
 * into view when the stage moves to it.
 */
function Thumbnails({
	locale,
	items,
	current,
	onSelect,
}: {
	locale: Locale;
	items: GalleryItem[];
	current: number;
	onSelect: (index: number) => void;
}) {
	const trackRef = useRef<HTMLUListElement>(null);
	const edges = useScrollEdges(trackRef);
	const step = useScrollStep(trackRef);
	const controls = useIdle();

	// Keep the current thumbnail in view, clear of the edges (the fades and buttons), without
	// scrolling the page. The row snaps to thumbnails' starts, so it scrolls to one: the current
	// thumbnail's own, or the first one far enough along for it to fit at the end.
	useEffect(() => {
		const track = trackRef.current;
		const thumb = track?.children[current];
		if (!track || !thumb) return;
		const box = track.getBoundingClientRect();
		const style = getComputedStyle(track);
		const paddingStart = Number.parseFloat(style.scrollPaddingInlineStart) || 0;
		const paddingEnd = Number.parseFloat(style.scrollPaddingInlineEnd) || 0;
		// Where the row scrolls to to put a thumbnail at its start.
		const snap = (element: Element) =>
			track.scrollLeft + element.getBoundingClientRect().left - box.left - paddingStart;
		const rect = thumb.getBoundingClientRect();
		const max = track.scrollWidth - track.clientWidth;
		let left: number | undefined;
		if (rect.left < box.left + paddingStart - 1) {
			left = snap(thumb);
		} else if (rect.right > box.right - paddingEnd + 1) {
			const needed = track.scrollLeft + rect.right - box.right + paddingEnd;
			const first = [...track.children].find((element) => snap(element) >= needed - 1);
			left = first ? snap(first) : max;
		}
		if (left !== undefined) track.scrollTo({ left: Math.max(0, Math.min(max, left)) });
	}, [current]);

	return (
		<nav
			aria-label={m.gallery_choose({}, { locale })}
			className="relative mt-3"
			onPointerMove={controls.wake}
			onPointerEnter={controls.wake}
		>
			<ul
				ref={trackRef}
				// With a mouse, padding as wide as the buttons keeps them off the thumbnails at rest.
				className="flex snap-x snap-mandatory scroll-px-1 justify-center-safe gap-3 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none] pointer-fine:scroll-px-10 pointer-fine:px-10 motion-safe:scroll-smooth"
			>
				{items.map((item, index) => (
					<li key={item.id} className="shrink-0 snap-start">
						<button
							type="button"
							onClick={() => onSelect(index)}
							aria-current={current === index ? "true" : undefined}
							aria-label={
								item.type === "image"
									? m.gallery_show({ index: index + 1 }, { locale })
									: m.gallery_show_video({ index: index + 1 }, { locale })
							}
							// Each thumbnail is as wide as its image's shape needs (a video's is 4:3), framed by
							// a thin light grey ring; the current one gets a thick dark ring, not only a
							// colour change.
							className={cn(
								"focus-ring flex h-12 min-w-8 items-center justify-center overflow-hidden bg-surface-muted text-ink-muted opacity-70 ring-1 ring-line-strong ring-offset-2 transition hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-2 aria-[current=true]:ring-ink sm:h-15",
								item.type === "video" && "w-16 sm:w-20",
							)}
						>
							{item.type === "image" ? (
								<CmsImage
									image={item.image}
									alt=""
									sizes="8rem"
									loading="lazy"
									className="h-full w-auto max-w-none"
								/>
							) : (
								<PlayIcon />
							)}
						</button>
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
			{(edges.start || edges.end) && (
				<Arrows
					locale={locale}
					awake={controls.awake}
					onStep={step}
					small
					labels={{
						previous: m.gallery_thumbs_previous({}, { locale }),
						next: m.gallery_thumbs_next({}, { locale }),
					}}
					className="inset-x-1"
				/>
			)}
		</nav>
	);
}

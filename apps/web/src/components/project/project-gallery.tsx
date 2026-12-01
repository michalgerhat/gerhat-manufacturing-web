import { useRef, useState } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { ExpandIcon, PlayIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { Arrows, GalleryVideo, Lightbox, type LightboxHandle, trackClass } from "./lightbox";
import { useIdle } from "./use-idle";
import { useSnapTrack } from "./use-snap-track";

export interface ProjectGalleryProps {
	locale: Locale;
	/** The design's title, for the gallery's and the lightbox's accessible names. */
	title: string;
	items: GalleryItem[];
	/** Whether the gallery is in the first screenful: its first image then loads with high priority. */
	aboveFold?: boolean;
}

/**
 * The design's images and videos: a swipeable scroll-snap carousel with thumbnails, and the
 * full-screen `Lightbox` for images. With a mouse, previous/next arrows
 * show while the pointer moves and fade out when it rests; touch screens swipe and get no
 * arrows. Without JavaScript the carousel still scrolls and snaps.
 */
export function ProjectGallery({ locale, title, items, aboveFold = true }: ProjectGalleryProps) {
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
										sizes="(min-width: 80rem) 44rem, (min-width: 64rem) 55vw, 92vw"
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
				<nav aria-label={m.gallery_choose({}, { locale })} className="mt-3">
					<ul className="flex justify-center-safe gap-2 overflow-x-auto p-1">
						{items.map((item, index) => (
							<li key={item.id} className="shrink-0">
								<button
									type="button"
									onClick={() => stage.goTo(index)}
									aria-current={stage.current === index ? "true" : undefined}
									aria-label={
										item.type === "image"
											? m.gallery_show({ index: index + 1 }, { locale })
											: m.gallery_show_video({ index: index + 1 }, { locale })
									}
									// The current thumbnail gets a thick ring, not only a colour change.
									className="focus-ring flex h-12 w-16 items-center justify-center overflow-hidden bg-surface-muted text-ink-muted opacity-70 ring-offset-2 transition hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-2 aria-[current=true]:ring-ink sm:h-15 sm:w-20"
								>
									{item.type === "image" ? (
										<CmsImage
											image={item.image}
											alt=""
											sizes="5rem"
											loading="lazy"
											className="size-full object-cover"
										/>
									) : (
										<PlayIcon />
									)}
								</button>
							</li>
						))}
					</ul>
				</nav>
			)}

			<Lightbox
				ref={lightboxRef}
				locale={locale}
				title={title}
				items={items}
				onClose={onLightboxClose}
			/>
		</section>
	);
}

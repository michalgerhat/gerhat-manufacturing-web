import { useId, useRef, useState } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ExpandIcon, PlayIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { useIdle } from "./use-idle";
import { useSnapTrack } from "./use-snap-track";

export interface ProjectGalleryProps {
	locale: Locale;
	/** The design's title, for the gallery's and the lightbox's accessible names. */
	title: string;
	items: GalleryItem[];
}

const trackClass =
	"relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [touch-action:manipulation] motion-safe:scroll-smooth focus-ring";

const arrowClass =
	"focus-ring pointer-events-auto inline-flex size-11 items-center justify-center rounded-full bg-surface/90 text-ink shadow-popover transition-[opacity,background-color] duration-300 hover:bg-surface";

/**
 * The design's images and videos: a swipeable scroll-snap carousel with thumbnails, and a
 * full-screen lightbox (native modal `<dialog>`) for images. With a mouse, previous/next arrows
 * show while the pointer moves and fade out when it rests; touch screens swipe and get no
 * arrows. Without JavaScript the carousel still scrolls and snaps.
 */
export function ProjectGallery({ locale, title, items }: ProjectGalleryProps) {
	const trackRef = useRef<HTMLDivElement>(null);
	const lightboxRef = useRef<HTMLDialogElement>(null);
	const lightboxTrackRef = useRef<HTMLDivElement>(null);
	const lightboxTitleId = useId();
	const [status, setStatus] = useState("");
	const settled = useRef(0);
	const count = items.length;

	const stage = useSnapTrack(trackRef, (index) => {
		// Announce only a change the visitor made, never the initial position.
		if (index === settled.current) return;
		settled.current = index;
		setStatus(m.gallery_status({ index: index + 1, count }, { locale }));
	});
	const lightbox = useSnapTrack(lightboxTrackRef);
	const stageControls = useIdle();
	const lightboxControls = useIdle();

	if (count === 0) return null;
	const multiple = count > 1;
	// Previous/next wrap around, so they never disable and drop focus.
	const step = (track: typeof stage, delta: number) =>
		track.goTo((track.current + delta + count) % count);

	const openLightbox = (index: number) => {
		lightboxRef.current?.showModal();
		lightbox.goTo(index, "instant");
		lightboxControls.wake();
	};

	const onLightboxClose = () => {
		for (const video of lightboxTrackRef.current?.querySelectorAll("video") ?? []) video.pause();
		const index = lightbox.current;
		stage.goTo(index, "instant");
		// The browser returns focus to the button that opened the lightbox. After browsing to
		// another item that button is off-screen in the track, so focus what is shown instead:
		// the image's button, the video, or else the track.
		const slide = trackRef.current?.querySelectorAll<HTMLElement>("[data-slide]")[index];
		const target =
			slide?.querySelector<HTMLElement>("button, video") ?? trackRef.current ?? undefined;
		target?.focus({ preventScroll: true });
	};

	const onLightboxKey = (event: React.KeyboardEvent) => {
		// The header's always-mounted Radix dropdowns cancel every Escape keydown on the document,
		// which stops the browser's own close request, so Escape closes the lightbox here.
		if (event.key === "Escape") {
			event.preventDefault();
			lightboxRef.current?.close();
			return;
		}
		if (!multiple || event.target instanceof HTMLVideoElement) return;
		if (event.key === "ArrowRight") step(lightbox, 1);
		else if (event.key === "ArrowLeft") step(lightbox, -1);
		else return;
		event.preventDefault();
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
										loading={index === 0 ? "high" : "lazy"}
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
					<Arrows
						locale={locale}
						awake={stageControls.awake}
						onStep={(delta) => step(stage, delta)}
						className="inset-x-3"
					/>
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

			<dialog
				ref={lightboxRef}
				aria-labelledby={lightboxTitleId}
				onClose={onLightboxClose}
				onKeyDown={onLightboxKey}
				onPointerMove={lightboxControls.wake}
				className="lightbox m-0 h-dvh max-h-none w-dvw max-w-none bg-neutral-950 p-0 text-white open:flex open:flex-col backdrop:bg-neutral-950"
			>
				<div className="flex min-h-16 items-center gap-4 ps-4 pe-2">
					{/* Not an h1: the dialog is always in the HTML, and the page keeps one h1. */}
					<h2 id={lightboxTitleId} className="min-w-0 flex-1 truncate text-base font-medium">
						{title}
					</h2>
					<button
						type="button"
						onClick={() => lightboxRef.current?.close()}
						aria-label={m.lightbox_close({}, { locale })}
						// biome-ignore lint/a11y/noAutofocus: the dialog's first control takes focus on open
						autoFocus
						className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
					>
						<CloseIcon />
					</button>
				</div>
				<div className="relative min-h-0 flex-1">
					{/* biome-ignore lint/a11y/useSemanticElements: carousel track and slides are groups, not form fieldsets */}
					<div
						ref={lightboxTrackRef}
						// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region must be focusable
						tabIndex={0}
						role="group"
						aria-label={m.gallery_slides({}, { locale })}
						className={cn(trackClass, "h-full focus-visible:outline-white")}
					>
						{items.map((item, index) => (
							// biome-ignore lint/a11y/useSemanticElements: carousel track and slides are groups, not form fieldsets
							<div
								key={item.id}
								role="group"
								aria-roledescription="slide"
								aria-label={slideLabel(index)}
								className="flex h-full w-full shrink-0 snap-center items-center justify-center p-2 sm:px-16"
							>
								{item.type === "image" ? (
									<CmsImage
										image={item.image}
										sizes="100vw"
										loading="lazy"
										className="max-h-full max-w-full object-contain"
									/>
								) : (
									<GalleryVideo item={item} index={index} locale={locale} preload="none" />
								)}
							</div>
						))}
					</div>
					{multiple && (
						<>
							<Arrows
								locale={locale}
								awake={lightboxControls.awake}
								onStep={(delta) => step(lightbox, delta)}
								className="inset-x-2"
							/>
							<p className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
								<span className="rounded-full bg-neutral-950/70 px-3 py-1 text-sm tabular-nums">
									{lightbox.current + 1} / {count}
								</span>
							</p>
						</>
					)}
				</div>
			</dialog>
		</section>
	);
}

/**
 * Previous/next buttons over a track, for mouse and keyboard; hidden on touch screens, where
 * visitors swipe. While `awake` is false they fade out and let clicks through, but a button with
 * keyboard focus always shows.
 */
function Arrows({
	locale,
	awake,
	onStep,
	className,
}: {
	locale: Locale;
	awake: boolean;
	onStep: (delta: number) => void;
	className?: string;
}) {
	const idle =
		!awake &&
		"pointer-events-none opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100";
	return (
		<div
			className={cn(
				"pointer-events-none absolute top-1/2 hidden -translate-y-1/2 justify-between pointer-fine:flex",
				className,
			)}
		>
			<button
				type="button"
				onClick={() => onStep(-1)}
				aria-label={m.gallery_previous({}, { locale })}
				className={cn(arrowClass, idle)}
			>
				<ChevronLeftIcon />
			</button>
			<button
				type="button"
				onClick={() => onStep(1)}
				aria-label={m.gallery_next({}, { locale })}
				className={cn(arrowClass, idle)}
			>
				<ChevronRightIcon />
			</button>
		</div>
	);
}

function GalleryVideo({
	item,
	index,
	locale,
	preload = "metadata",
}: {
	item: Extract<GalleryItem, { type: "video" }>;
	index: number;
	locale: Locale;
	/** `none` where the player isn't seen on load (the lightbox), so it isn't fetched twice. */
	preload?: "metadata" | "none";
}) {
	return (
		// biome-ignore lint/a11y/useMediaCaption: owner uploads have no caption files yet
		<video
			controls
			playsInline
			preload={preload}
			width={item.width ?? undefined}
			height={item.height ?? undefined}
			aria-label={item.label || m.gallery_video({ index: index + 1 }, { locale })}
			className="max-h-full max-w-full"
		>
			<source src={item.src} type={item.mime} />
		</video>
	);
}

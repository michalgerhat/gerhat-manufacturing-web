import {
	type CSSProperties,
	type KeyboardEvent,
	type Ref,
	useId,
	useImperativeHandle,
	useRef,
} from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem, ImageData } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { useIdle } from "./use-idle";
import { useSnapTrack } from "./use-snap-track";

export const trackClass =
	"relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [touch-action:manipulation] motion-safe:scroll-smooth focus-ring";

const arrowClass =
	"focus-ring pointer-events-auto inline-flex items-center justify-center rounded-full bg-surface/90 text-ink shadow-popover transition-[opacity,background-color] duration-300 hover:bg-surface";

/**
 * Alt texts for a gallery's items, by index: an image's own from the CMS, else the gallery's title
 * (the design's, or a block's heading) with the image's place among the images ("Title – image 2
 * of 5"; the title alone for a single image), so search engines and screen readers get more than
 * an empty `alt`. Videos get `undefined`.
 */
export function galleryAlts(items: GalleryItem[], title: string, locale: Locale) {
	const count = items.filter((item) => item.type === "image").length;
	let index = 0;
	return items.map((item) => {
		if (item.type !== "image") return undefined;
		index += 1;
		if (item.image.alt) return item.image.alt;
		return count === 1 ? title : m.gallery_image_alt({ title, index, count }, { locale });
	});
}

/** The name the open and close morph gives the image (one element carries it at a time). */
const MORPH = "lightbox-media";

/** The morph runs where the browser has view transitions and the visitor hasn't asked for less motion. */
const canMorph = () =>
	"startViewTransition" in document && !matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface LightboxHandle {
	/** Opens the lightbox on the item at `index`. */
	open: (index: number) => void;
}

export interface LightboxProps {
	locale: Locale;
	/** The lightbox's accessible name and visible title. */
	title: string;
	items: GalleryItem[];
	/** Called with the index of the item shown when the visitor closes the lightbox. */
	onClose?: (index: number) => void;
	/**
	 * The image on the page for an item, if it shows there: the lightbox grows out of it on opening
	 * and shrinks back into it on closing. Without one it just appears and goes.
	 */
	sourceFor?: (index: number) => HTMLElement | null;
	ref?: Ref<LightboxHandle>;
}

/**
 * A full-screen lightbox (native modal `<dialog>`: focus handling, Escape and an inert page come
 * from the browser). With more than one item it browses them: swipe, arrow keys, and with a mouse
 * previous/next buttons that fade out while the pointer rests. With one item it just shows it.
 *
 * Opening an image morphs it from its place on the page (`sourceFor`) into the lightbox, and
 * closing (the button or Escape) morphs the one shown back to its place, with a view transition;
 * the page fades to and from black around it. Without view transitions, or with reduced motion,
 * the lightbox appears and goes at once.
 */
export function Lightbox({ locale, title, items, onClose, sourceFor, ref }: LightboxProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const trackRef = useRef<HTMLDivElement>(null);
	const titleId = useId();
	const track = useSnapTrack(trackRef);
	const controls = useIdle();
	const count = items.length;
	const multiple = count > 1;
	const alts = galleryAlts(items, title, locale);

	const slideImage = (index: number) =>
		trackRef.current?.children[index]?.querySelector("img") ?? null;

	const open = (index: number) => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		const show = () => {
			dialog.showModal();
			track.goTo(index, "instant");
			controls.wake();
		};
		const source = sourceFor?.(index);
		const target = slideImage(index);
		if (!source || !target || !canMorph()) return show();
		// The slide's image is lazy: fetch it now, and give it a moment to be ready, so the morph
		// ends on the image rather than on an empty box.
		target.loading = "eager";
		source.style.viewTransitionName = MORPH;
		const transition = document.startViewTransition(async () => {
			source.style.viewTransitionName = "";
			show();
			target.style.viewTransitionName = MORPH;
			await Promise.race([target.decode().catch(() => {}), wait(300)]);
		});
		transition.finished.finally(() => {
			target.style.viewTransitionName = "";
		});
	};

	const close = () => {
		const dialog = dialogRef.current;
		if (!dialog?.open) return;
		const source = sourceFor?.(track.current);
		const target = slideImage(track.current);
		if (!source || !target || !canMorph()) return dialog.close();
		target.style.viewTransitionName = MORPH;
		const transition = document.startViewTransition(() => {
			target.style.viewTransitionName = "";
			dialog.close();
			// The visitor may have browsed to an image scrolled out of view: bring it back first.
			source.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
			source.style.viewTransitionName = MORPH;
		});
		transition.finished.finally(() => {
			source.style.viewTransitionName = "";
		});
	};

	useImperativeHandle(ref, () => ({ open }));

	// Previous/next wrap around, so they never disable and drop focus.
	const step = (delta: number) => track.goTo((track.current + delta + count) % count);

	const onDialogClose = () => {
		for (const video of trackRef.current?.querySelectorAll("video") ?? []) video.pause();
		onClose?.(track.current);
	};

	const onKey = (event: KeyboardEvent) => {
		if (!multiple || event.target instanceof HTMLVideoElement) return;
		if (event.key === "ArrowRight") step(1);
		else if (event.key === "ArrowLeft") step(-1);
		else return;
		event.preventDefault();
	};

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			onClose={onDialogClose}
			// Escape closes through `close` too, so it morphs back like the button.
			onCancel={(event) => {
				event.preventDefault();
				close();
			}}
			onKeyDown={onKey}
			onPointerMove={controls.wake}
			className="lightbox m-0 h-dvh max-h-none w-dvw max-w-none bg-neutral-950 p-0 text-white open:flex open:flex-col backdrop:bg-neutral-950"
		>
			<div className="flex min-h-16 items-center gap-4 ps-4 pe-2">
				{/* Not an h1: the dialog is always in the HTML, and the page keeps one h1. */}
				<h2 id={titleId} className="min-w-0 flex-1 truncate text-base font-medium">
					{title}
				</h2>
				<button
					type="button"
					onClick={close}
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
					ref={trackRef}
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
							aria-label={m.gallery_slide({ index: index + 1, count }, { locale })}
							className="[container-type:size] flex h-full w-full shrink-0 snap-center items-center justify-center p-2 sm:px-16"
						>
							{item.type === "image" ? (
								<SlideImage image={item.image} alt={alts[index]} />
							) : (
								<GalleryVideo item={item} index={index} locale={locale} preload="none" />
							)}
						</div>
					))}
				</div>
				{multiple && (
					<>
						<Arrows locale={locale} awake={controls.awake} onStep={step} className="inset-x-2" />
						<p className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
							<span className="rounded-full bg-neutral-950/70 px-3 py-1 text-sm tabular-nums">
								{track.current + 1} / {count}
							</span>
						</p>
					</>
				)}
			</div>
		</dialog>
	);
}

/**
 * An image as large as its slide allows, never enlarged, on white: a transparent one (a black logo)
 * would vanish on the lightbox's black. Its box has the image's exact shape (from the slide's
 * height, `cqh`), so the white never shows as bars beside it.
 */
function SlideImage({ image, alt }: { image: ImageData; alt?: string }) {
	const ratio = image.width && image.height ? image.width / image.height : null;
	return (
		<CmsImage
			image={image}
			alt={alt}
			sizes="100vw"
			loading="lazy"
			style={ratio ? ({ "--media-ratio": ratio } as CSSProperties) : undefined}
			className={
				ratio
					? "h-auto max-w-[min(100%,100cqh*var(--media-ratio))] bg-surface"
					: "max-h-full max-w-full object-contain"
			}
		/>
	);
}

/**
 * Previous/next buttons over a track, for mouse and keyboard; hidden on touch screens, where
 * visitors swipe. While `awake` is false they fade out and let clicks through, but a button with
 * keyboard focus always shows.
 */
export function Arrows({
	locale,
	awake,
	onStep,
	labels,
	small = false,
	className,
}: {
	locale: Locale;
	awake: boolean;
	onStep: (delta: number) => void;
	/** Accessible names of the buttons; "Previous item" / "Next item" by default. */
	labels?: { previous: string; next: string };
	/** Smaller buttons, for a strip of small items (the gallery's thumbnails). */
	small?: boolean;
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
				aria-label={labels?.previous ?? m.gallery_previous({}, { locale })}
				className={cn(arrowClass, small ? "size-8" : "size-11", idle)}
			>
				<ChevronLeftIcon size={small ? 18 : undefined} />
			</button>
			<button
				type="button"
				onClick={() => onStep(1)}
				aria-label={labels?.next ?? m.gallery_next({}, { locale })}
				className={cn(arrowClass, small ? "size-8" : "size-11", idle)}
			>
				<ChevronRightIcon size={small ? 18 : undefined} />
			</button>
		</div>
	);
}

export function GalleryVideo({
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

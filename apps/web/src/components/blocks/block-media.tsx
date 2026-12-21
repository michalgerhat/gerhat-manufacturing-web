import type { CSSProperties } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import { ExpandIcon } from "#/icons";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { m } from "#/paraglide/messages";

export interface BlockMediaProps {
	locale: Locale;
	media: GalleryItem;
	/** Rendered width per breakpoint, for the image's `srcset`. */
	sizes: string;
	/** The first block on the page: load eagerly with high priority (the likely LCP element). */
	priority?: boolean;
	/** Makes an image a button that opens it full size (videos play in place instead). */
	onOpen?: () => void;
	/** The open button's accessible name. */
	openLabel?: string;
	/** The image's alt text, when it differs from its own (a gallery's fallback, see `galleryAlts`). */
	alt?: string;
	/** Never taller than the screen: it gets narrower instead (`fit-screen` in styles.css). */
	fitScreen?: boolean;
	/** Classes for the element itself: the image, the open button or the video. */
	className?: string;
	/** Extra classes for the image inside the open button. */
	imageClassName?: string;
}

/**
 * An image or an uploaded video inside a block, at its own aspect ratio (width and height reserve
 * the space, so nothing shifts). Videos get controls, play inline and fetch only their metadata
 * until played. With `onOpen`, an image is a button that opens the lightbox.
 */
export function BlockMedia({
	locale,
	media,
	sizes,
	priority = false,
	onOpen,
	openLabel,
	alt,
	fitScreen = false,
	className: ownClassName,
	imageClassName,
}: BlockMediaProps) {
	const { width, height } = media.type === "image" ? media.image : media;
	const fit = fitScreen && width && height;
	const className = cn(fit && "fit-screen", ownClassName);
	const style = fit ? ({ "--media-ratio": width / height } as CSSProperties) : undefined;
	if (media.type === "image") {
		const image = (
			<CmsImage
				image={media.image}
				alt={alt}
				sizes={sizes}
				loading={priority ? "high" : "lazy"}
				style={onOpen ? undefined : style}
				className={cn("h-auto w-full", imageClassName, !onOpen && className)}
			/>
		);
		if (!onOpen) return image;
		return (
			<button
				type="button"
				onClick={onOpen}
				style={style}
				aria-label={openLabel ?? m.lightbox_open({}, { locale })}
				className={cn("group/open focus-ring relative block w-full cursor-zoom-in", className)}
			>
				{image}
				<span className="pointer-events-none absolute end-3 bottom-3 inline-flex size-9 items-center justify-center rounded-full bg-surface/85 text-ink opacity-0 shadow-popover transition-opacity group-hover/open:opacity-100 group-focus-visible/open:opacity-100">
					<ExpandIcon size={18} />
				</span>
			</button>
		);
	}
	return (
		// biome-ignore lint/a11y/useMediaCaption: owner uploads have no caption files yet
		<video
			controls
			playsInline
			preload="metadata"
			width={media.width ?? 1600}
			height={media.height ?? 900}
			style={style}
			aria-label={media.label || m.block_video_title({}, { locale })}
			className={cn("h-auto w-full bg-neutral-950", className)}
		>
			<source src={media.src} type={media.mime} />
		</video>
	);
}

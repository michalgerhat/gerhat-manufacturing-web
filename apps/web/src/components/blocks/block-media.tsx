import { CmsImage } from "#/components/ui/cms-image";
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
	className?: string;
}

/**
 * An image or an uploaded video inside a block, at its own aspect ratio (width and height reserve
 * the space, so nothing shifts). Videos get controls, play inline and fetch only their metadata
 * until played.
 */
export function BlockMedia({ locale, media, sizes, priority = false, className }: BlockMediaProps) {
	if (media.type === "image") {
		return (
			<CmsImage
				image={media.image}
				sizes={sizes}
				loading={priority ? "high" : "lazy"}
				className={cn("h-auto w-full", className)}
			/>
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
			aria-label={media.label || m.block_video_title({}, { locale })}
			className={cn("h-auto w-full bg-neutral-950", className)}
		>
			<source src={media.src} type={media.mime} />
		</video>
	);
}

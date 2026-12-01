import type { ComponentProps } from "react";
import type { ImageData } from "#/lib/media";

export type CmsImageProps = Omit<ComponentProps<"img">, "src" | "srcSet" | "alt" | "loading"> & {
	image: ImageData;
	/** Rendered width per breakpoint, so the browser picks the right `srcset` candidate. */
	sizes: string;
	/**
	 * `high`: the page's LCP image (`fetchpriority="high"`, never lazy). `lazy`: below the fold.
	 * Omit for normal priority.
	 */
	loading?: "high" | "lazy";
	alt?: string;
};

/**
 * A CMS image with a responsive `srcset` and its intrinsic size, so the layout reserves space
 * before it loads (no CLS).
 */
export function CmsImage({ image, sizes, loading, alt, ...props }: CmsImageProps) {
	return (
		<img
			src={image.src}
			srcSet={image.srcSet ?? undefined}
			sizes={image.srcSet ? sizes : undefined}
			width={image.width ?? undefined}
			height={image.height ?? undefined}
			alt={alt ?? image.alt}
			decoding="async"
			loading={loading === "lazy" ? "lazy" : undefined}
			fetchPriority={loading === "high" ? "high" : undefined}
			{...props}
		/>
	);
}

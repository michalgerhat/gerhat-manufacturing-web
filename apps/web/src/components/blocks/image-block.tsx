import { CmsImage } from "#/components/ui/cms-image";
import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { BlockMedia } from "./block-media";

export interface ImageBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "image" }>;
	/** Names an image without alternative text (the page's title). */
	title: string;
	priority?: boolean;
}

/**
 * One image on its own, whole and at its own shape. In the page column it is centred, never
 * enlarged past its size nor taller than the screen (`fit-screen`). With `fullWidth` it goes edge
 * to edge across the screen, whatever its height. It stands alone at its largest already, so it
 * doesn't open in a lightbox.
 */
export function ImageBlock({ locale, block, title, priority = false }: ImageBlockProps) {
	const { image, fullWidth } = block;
	const alt = image.alt || title;
	if (fullWidth) {
		return (
			<div className="full-bleed">
				<CmsImage
					image={image}
					alt={alt}
					sizes="100vw"
					loading={priority ? "high" : "lazy"}
					className="h-auto w-full"
				/>
			</div>
		);
	}
	const media = { type: "image", id: block.key, image } as const;
	const height =
		image.width && image.height ? `, ${Math.ceil((image.width / image.height) * 100)}vh` : "";
	return (
		<div className="mx-auto" style={{ maxWidth: image.width ?? undefined }}>
			<BlockMedia
				locale={locale}
				media={media}
				sizes={`min(76rem, 92vw${height})`}
				priority={priority}
				fitScreen
				alt={alt}
			/>
		</div>
	);
}

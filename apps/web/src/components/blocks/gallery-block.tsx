import { useRef } from "react";
import { DesignGallery } from "#/components/design/design-gallery";
import { galleryAlts, Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { containedSizes, type SizeRule } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { BlockMedia } from "./block-media";
import { BlockSection } from "./block-section";

/** A grid tile's aspect ratio (`aspect-4/3`) and widths, for picking each image's `srcset` file. */
const TILE_RATIO = 4 / 3;
const TILE_SIZES: readonly SizeRule[] = [
	{ media: "(min-width: 80rem)", width: 25, unit: "rem" },
	{ media: "(min-width: 64rem)", width: 31, unit: "vw" },
	{ width: 46, unit: "vw" },
];

export interface GalleryBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "gallery" }>;
	/** Names the carousel when the block has no heading (the page's title). */
	title: string;
	priority?: boolean;
}

/**
 * Images and videos as a grid (uniform 4:3 tiles, each file whole, never cropped) or as the design
 * page's carousel. Either way an image opens the lightbox, which browses the whole gallery. The
 * grid steps down from three columns to two.
 */
export function GalleryBlock({ locale, block, title, priority = false }: GalleryBlockProps) {
	const gridRef = useRef<HTMLUListElement>(null);
	const lightboxRef = useRef<LightboxHandle>(null);
	const name = block.heading ?? title;
	const alts = galleryAlts(block.items, name, locale);

	// Back from the lightbox, focus the tile of the item the visitor ended on.
	const onLightboxClose = (index: number) => {
		const tile = gridRef.current?.children[index];
		tile?.querySelector<HTMLElement>("button, video")?.focus();
	};

	return (
		<BlockSection heading={block.heading}>
			{block.layout === "carousel" ? (
				<div className="mx-auto max-w-4xl">
					<DesignGallery locale={locale} title={name} items={block.items} aboveFold={priority} />
				</div>
			) : (
				<>
					<ul ref={gridRef} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
						{block.items.map((item, index) => (
							<li
								key={item.id}
								className="flex aspect-4/3 items-center justify-center bg-surface-muted"
							>
								<BlockMedia
									locale={locale}
									media={item}
									sizes={
										item.type === "image" ? containedSizes(item.image, TILE_RATIO, TILE_SIZES) : ""
									}
									priority={priority && index === 0}
									onOpen={() => lightboxRef.current?.open(index)}
									openLabel={m.gallery_open({ index: index + 1 }, { locale })}
									alt={alts[index]}
									className="size-full"
									imageClassName="size-full object-contain"
								/>
							</li>
						))}
					</ul>
					<Lightbox
						ref={lightboxRef}
						locale={locale}
						title={name}
						items={block.items}
						onClose={onLightboxClose}
					/>
				</>
			)}
		</BlockSection>
	);
}

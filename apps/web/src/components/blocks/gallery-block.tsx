import { ProjectGallery } from "#/components/project/project-gallery";
import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { BlockMedia } from "./block-media";
import { BlockSection } from "./block-section";

export interface GalleryBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "gallery" }>;
	/** Names the carousel when the block has no heading (the page's title). */
	title: string;
	priority?: boolean;
}

/**
 * Images and videos as a grid (uniform 4:3 tiles, each file whole, never cropped) or as the design
 * page's carousel with its lightbox. The grid steps down from three columns to two.
 */
export function GalleryBlock({ locale, block, title, priority = false }: GalleryBlockProps) {
	return (
		<BlockSection heading={block.heading}>
			{block.layout === "carousel" ? (
				<div className="mx-auto max-w-4xl">
					<ProjectGallery
						locale={locale}
						title={block.heading ?? title}
						items={block.items}
						aboveFold={priority}
					/>
				</div>
			) : (
				<ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
					{block.items.map((item, index) => (
						<li
							key={item.id}
							className="flex aspect-4/3 items-center justify-center bg-surface-muted"
						>
							<BlockMedia
								locale={locale}
								media={item}
								sizes="(min-width: 80rem) 25rem, (min-width: 64rem) 31vw, 46vw"
								priority={priority && index === 0}
								className="size-full object-contain"
							/>
						</li>
					))}
				</ul>
			)}
		</BlockSection>
	);
}

import { type CSSProperties, useRef } from "react";
import { DesignGallery } from "#/components/design/design-gallery";
import { Arrows, galleryAlts, Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import { useIdle } from "#/components/design/use-idle";
import { useScrollEdges, useScrollStep } from "#/components/design/use-scroll-row";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { BlockMedia } from "./block-media";
import { BlockSection } from "./block-section";

/** The row's height (rem) from `lg`, from `sm` and below: `h-104 sm:h-80 h-56`. */
const ROW_HEIGHTS = { lg: 26, sm: 20, base: 14 } as const;

/** Width over height; a video without known dimensions is taken as 16:9. */
function ratioOf(item: GalleryItem): number {
	const { width, height } = item.type === "image" ? item.image : item;
	return width && height ? width / height : 16 / 9;
}

/** An item's rendered width at each row height, for picking its `srcset` file. */
function rowSizes(ratio: number): string {
	const at = (rem: number) => `${Math.ceil(rem * ratio)}rem`;
	return `(min-width: 64rem) ${at(ROW_HEIGHTS.lg)}, (min-width: 40rem) ${at(ROW_HEIGHTS.sm)}, ${at(ROW_HEIGHTS.base)}`;
}

const fadeClass =
	"pointer-events-none absolute inset-y-0 w-12 sm:w-24 from-surface to-transparent opacity-0 transition-opacity duration-200 data-[visible]:opacity-100";

export interface GalleryBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "gallery" }>;
	/** Names the carousel when the block has no heading (the page's title). */
	title: string;
	priority?: boolean;
}

/**
 * Images and videos as a row or as the design page's carousel. Either way an image opens the
 * lightbox, which browses the whole gallery.
 *
 * The row shows every file whole, at its own aspect ratio and all at one height, on one line across
 * the whole window, that scrolls sideways (snapping to each file's start), as far from the screen's
 * edges as the files are from each other. While the files don't fill the window they are centred. A white fade marks each screen edge
 * with more to scroll to; with a mouse, previous/next buttons near the screen's edges move it a
 * file at a time, and touch screens swipe. A file wider than the window gets narrower, letterboxed.
 */
export function GalleryBlock({ locale, block, title, priority = false }: GalleryBlockProps) {
	const trackRef = useRef<HTMLUListElement>(null);
	const lightboxRef = useRef<LightboxHandle>(null);
	const edges = useScrollEdges(trackRef);
	const step = useScrollStep(trackRef);
	const controls = useIdle();
	const name = block.heading ?? title;
	const alts = galleryAlts(block.items, name, locale);
	const itemAt = (index: number) => trackRef.current?.children[index];

	// Back from the lightbox, focus the item the visitor ended on (scrolling it into view).
	const onLightboxClose = (index: number) =>
		itemAt(index)?.querySelector<HTMLElement>("button, video")?.focus();

	return (
		<BlockSection heading={block.heading}>
			{block.layout === "carousel" ? (
				<div className="mx-auto max-w-4xl">
					<DesignGallery locale={locale} title={name} items={block.items} aboveFold={priority} />
				</div>
			) : (
				<>
					<div className="relative" onPointerMove={controls.wake} onPointerEnter={controls.wake}>
						<div className="full-bleed relative">
							{/* As far from the screen's edges as the files are from each other, not glued to them. */}
							<ul
								ref={trackRef}
								className="flex h-56 scroll-px-3 px-3 snap-x snap-mandatory justify-center-safe gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:h-80 sm:scroll-px-4 sm:gap-4 sm:px-4 lg:h-104 motion-safe:scroll-smooth"
							>
								{block.items.map((item, index) => {
									const ratio = ratioOf(item);
									return (
										<li
											key={item.id}
											className="flex h-full max-w-full shrink-0 snap-start items-center justify-center bg-surface-muted"
											style={{ aspectRatio: ratio } as CSSProperties}
										>
											<BlockMedia
												locale={locale}
												media={item}
												sizes={item.type === "image" ? rowSizes(ratio) : ""}
												priority={priority && index === 0}
												onOpen={() => lightboxRef.current?.open(index)}
												openLabel={m.gallery_open({ index: index + 1 }, { locale })}
												alt={alts[index]}
												className="size-full"
												imageClassName="size-full object-contain"
											/>
										</li>
									);
								})}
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
							{/* Near the screen's edges, like the row. */}
							{(edges.start || edges.end) && (
								<Arrows
									locale={locale}
									awake={controls.awake}
									onStep={step}
									className="inset-x-3 sm:inset-x-6"
								/>
							)}
						</div>
					</div>
					<Lightbox
						ref={lightboxRef}
						locale={locale}
						title={name}
						items={block.items}
						sourceFor={(index) => itemAt(index)?.querySelector("img") ?? null}
						onClose={onLightboxClose}
					/>
				</>
			)}
		</BlockSection>
	);
}

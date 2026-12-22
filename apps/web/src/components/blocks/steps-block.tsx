import { useRef } from "react";
import { DesignGallery } from "#/components/design/design-gallery";
import { galleryAlts, Lightbox, type LightboxHandle } from "#/components/design/lightbox";
import { Markdown } from "#/components/ui/markdown";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { SizeRule } from "#/lib/media";
import { m } from "#/paraglide/messages";
import { BlockMedia } from "./block-media";
import { BlockSection } from "./block-section";

/** A step's media column: 18rem from `md` up, else under the text. */
const STEP_MEDIA_SIZES = "(min-width: 48rem) 18rem, 80vw";
/**
 * A step's media column in a block with a carousel: two thirds of the page column beside the text
 * from `lg` up (about 47rem at its widest), else under the text, nearly the screen's width.
 */
const WIDE_MEDIA_SIZES: readonly SizeRule[] = [
	{ media: "(min-width: 80rem)", width: 47, unit: "rem" },
	{ media: "(min-width: 64rem)", width: 58, unit: "vw" },
	{ width: 92, unit: "vw" },
];

/** `rules` as a `sizes` attribute. */
function sizesOf(rules: readonly SizeRule[]): string {
	return rules
		.map(({ media, width, unit }) => (media ? `${media} ${width}${unit}` : `${width}${unit}`))
		.join(", ");
}

export interface StepsBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "steps" }>;
	/** Names the lightbox when the block has no heading (the page's title). */
	title: string;
}

/**
 * Numbered steps on a timeline, centred on the page: each with a title, Markdown text and an
 * optional image right beside it (below it on narrow screens), or several as a carousel with
 * thumbnails. All steps share one grid (`subgrid`), so the text column is only as wide as the
 * widest text needs (up to 28rem) and the images line up. A block with a carousel takes the page
 * column's whole width, text and media 1:2 (the media below the text under `lg`). The list is an `<ol>`, so the numbers
 * are also in the markup. A step's single image opens the lightbox, which browses the single
 * images of all the steps; a carousel's image opens the carousel's own. A step with an anchor
 * has it as its `id`, so a link can lead to that step.
 */
export function StepsBlock({ locale, block, title }: StepsBlockProps) {
	// Under the block's h2, or in its place when it has none, so the outline skips no level.
	const ItemHeading = block.heading ? "h3" : "h2";
	const listRef = useRef<HTMLOListElement>(null);
	const lightboxRef = useRef<LightboxHandle>(null);
	const name = block.heading ?? title;
	// The steps with one file each; a step with several has its own carousel.
	const single = (step: (typeof block.items)[number]) =>
		step.media.length === 1 ? step.media[0] : undefined;
	const images = block.items.flatMap((step) => {
		const media = single(step);
		return media?.type === "image" ? [media] : [];
	});
	const alts = galleryAlts(images, name, locale);
	// Back from the lightbox, focus the image the visitor ended on.
	const onLightboxClose = (index: number) =>
		listRef.current?.querySelectorAll<HTMLElement>("[data-step-image] button")[index]?.focus();
	const hasMedia = block.items.some((step) => step.media.length > 0);
	const hasCarousel = block.items.some((step) => step.media.length > 1);
	const mediaClass = cn(
		"col-start-2 mt-4 min-w-0",
		hasCarousel ? "lg:col-start-3 lg:mt-0" : "md:col-start-3 md:mt-0",
	);
	return (
		<BlockSection heading={block.heading} headingClassName="text-center">
			<ol
				ref={listRef}
				className={cn(
					"mx-auto grid w-full grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 sm:gap-x-6 md:gap-x-8",
					hasCarousel
						? "lg:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,2fr)]"
						: hasMedia
							? "md:w-fit md:max-w-full md:grid-cols-[2.5rem_fit-content(28rem)_18rem]"
							: "md:w-fit md:max-w-full md:grid-cols-[2.5rem_fit-content(36rem)]",
				)}
			>
				{block.items.map((step, index) => {
					const media = single(step);
					const image = media?.type === "image" ? images.indexOf(media) : -1;
					return (
						<li
							// Titles can repeat; the position is the stable identity.
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static
							key={index}
							id={step.anchor}
							// Opened by its anchor, clear of the sticky header (in a tab, also of the row of tabs:
							// the tabs' own `scroll-mt` wins).
							className={cn(
								"relative col-span-full grid grid-cols-subgrid scroll-mt-24 last:pb-0 lg:scroll-mt-32",
								hasMedia ? "pb-8" : "pb-10",
							)}
						>
							{/* The timeline: a line from this step's number down to the next one. */}
							{index < block.items.length - 1 && (
								<span
									aria-hidden="true"
									className="absolute start-5 top-10 bottom-0 w-px -translate-x-1/2 bg-line-strong rtl:translate-x-1/2"
								/>
							)}
							<span
								aria-hidden="true"
								className="relative inline-flex size-10 items-center justify-center rounded-full bg-accent-fill font-semibold text-on-accent tabular-nums"
							>
								{index + 1}
							</span>
							<div className="max-w-[36rem] pt-1.5">
								<ItemHeading className="text-lg font-semibold">
									<span className="sr-only">
										{m.block_steps_step({ index: index + 1 }, { locale })}:{" "}
									</span>
									{step.title}
								</ItemHeading>
								{step.body && (
									<Markdown className="mt-2 text-ink-muted" headingLevel={block.heading ? 3 : 2}>
										{step.body}
									</Markdown>
								)}
							</div>
							{step.media.length > 1 && (
								<div className={mediaClass}>
									<DesignGallery
										locale={locale}
										title={step.title}
										items={step.media}
										aboveFold={false}
										stageSizes={WIDE_MEDIA_SIZES}
									/>
								</div>
							)}
							{media && (
								<div data-step-image={image >= 0 || undefined} className={mediaClass}>
									<BlockMedia
										locale={locale}
										media={media}
										sizes={hasCarousel ? sizesOf(WIDE_MEDIA_SIZES) : STEP_MEDIA_SIZES}
										onOpen={() => lightboxRef.current?.open(image)}
										openLabel={m.gallery_open({ index: image + 1 }, { locale })}
										alt={alts[image]}
										className="bg-surface-muted"
									/>
								</div>
							)}
							{/* With media, a line to the next step, from the text on: the timeline runs on
							    beside it. Steps of text alone are told apart by their numbers. */}
							{hasMedia && index < block.items.length - 1 && (
								<div aria-hidden="true" className="col-[2/-1] mt-8 border-t border-line" />
							)}
						</li>
					);
				})}
			</ol>
			{images.length > 0 && (
				<Lightbox
					ref={lightboxRef}
					locale={locale}
					title={name}
					items={images}
					sourceFor={(index) =>
						listRef.current?.querySelectorAll<HTMLElement>("[data-step-image] img")[index] ?? null
					}
					onClose={onLightboxClose}
				/>
			)}
		</BlockSection>
	);
}

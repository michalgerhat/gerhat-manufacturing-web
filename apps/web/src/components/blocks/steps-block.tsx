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
const STEP_MEDIA_SIZES: readonly SizeRule[] = [
	{ media: "(min-width: 48rem)", width: 18, unit: "rem" },
	{ width: 80, unit: "vw" },
];

export interface StepsBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "steps" }>;
	/** Names the lightbox when the block has no heading (the page's title). */
	title: string;
}

/**
 * Numbered steps on a timeline, centred on the page: each with a title, Markdown text and an
 * optional image right beside it (below it on narrow screens), or several as a small carousel with
 * thumbnails. All steps share one grid (`subgrid`), so the text column is only as wide as the
 * widest text needs (up to 28rem) and the images line up. The list is an `<ol>`, so the numbers
 * are also in the markup. A step's single image opens the lightbox, which browses the single
 * images of all the steps; a carousel's image opens the carousel's own.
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
	return (
		<BlockSection heading={block.heading} headingClassName="text-center">
			<ol
				ref={listRef}
				className={cn(
					"mx-auto grid w-full grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 sm:gap-x-6 md:w-fit md:max-w-full md:gap-x-8",
					hasMedia
						? "md:grid-cols-[2.5rem_fit-content(28rem)_18rem]"
						: "md:grid-cols-[2.5rem_fit-content(36rem)]",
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
							className="relative col-span-full grid grid-cols-subgrid pb-10 last:pb-0"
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
							<div className="pt-1.5">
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
								<div className="col-start-2 mt-4 min-w-0 md:col-start-3 md:mt-0">
									<DesignGallery
										locale={locale}
										title={step.title}
										items={step.media}
										aboveFold={false}
										stageSizes={STEP_MEDIA_SIZES}
									/>
								</div>
							)}
							{media && (
								<div
									data-step-image={image >= 0 || undefined}
									className="col-start-2 mt-4 md:col-start-3 md:mt-0"
								>
									<BlockMedia
										locale={locale}
										media={media}
										sizes="(min-width: 48rem) 18rem, 80vw"
										onOpen={() => lightboxRef.current?.open(image)}
										openLabel={m.gallery_open({ index: image + 1 }, { locale })}
										alt={alts[image]}
										className="bg-surface-muted"
									/>
								</div>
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

import { useId } from "react";
import { Button } from "#/components/ui/button";
import { CmsImage } from "#/components/ui/cms-image";
import { ExternalLinkIcon } from "#/icons";
import type { Block } from "#/lib/blocks";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { GalleryItem } from "#/lib/media";
import { isHttpUrl } from "#/lib/paths";
import { blockHeadingClass } from "./block-section";
import { LaneTrack, laneVars } from "./lane-track";

export type RichDesignLaneBlockData = Extract<Block, { type: "rich-design-lane" }>;

export interface RichDesignLaneBlockProps {
	locale: Locale;
	block: RichDesignLaneBlockData;
	/** The lane opens the page: its media and first cover load with high priority. */
	priority?: boolean;
}

/**
 * From `md` up: the media column's fixed width, the space where cards scrolling towards it fade
 * out (`LaneTrack`'s `panel`), how far that space reaches back over the column, and how far the
 * media reaches above and below the lane.
 */
const panelVars = cn(
	"md:[--lane-panel:18rem] md:[--lane-fade:5rem] md:[--lane-overlap:2rem]",
	"lg:[--lane-panel:24rem] lg:[--lane-fade:7rem] lg:[--lane-overlap:3.5rem]",
	"md:[--lane-bleed:3rem] lg:[--lane-bleed:4rem]",
);

/**
 * The image covers the column and the space beside the page column, cropped to the block's
 * height, so it is often wider than both.
 */
const MEDIA_SIZES = "(min-width: 64rem) 50vw, (min-width: 48rem) 60vw, 100vw";

/**
 * A design lane with a heading and text centred above its cards and the owner's image or video
 * beside them. The text stands on the page's white, never on the media, so it reads whatever the
 * image. From `md` up the media fills a fixed-width column at the page column's start or end
 * (`mediaPosition`), the block's full height and a little more, reaching out to the screen's edge
 * (cropped to fill it) and fading into white towards the cards; the text and the lane sit beside
 * it. The lane runs out to the screen's other edge and scrolls and pages like a plain one
 * (`LaneTrack`); cards moving towards the media fade into it. Below `md` the media is a
 * full-width banner fading into white behind the text and the top of the grid of cards. An optional
 * button (`cta`) stands centred below the cards. Too few cards to fill the lane sit centred under
 * the text. Without
 * media it is a plain lane with a centred heading.
 */
export function RichDesignLaneBlock({ locale, block, priority = false }: RichDesignLaneBlockProps) {
	const id = useId();
	const { media } = block;
	const hasText = block.heading !== null || block.text !== null;
	const Wrapper = block.heading ? "section" : "div";
	const right = block.mediaPosition === "right";

	return (
		<Wrapper
			aria-labelledby={block.heading ? id : undefined}
			className={cn(
				laneVars,
				panelVars,
				"relative grid",
				media && "md:py-(--lane-bleed)",
				media &&
					(right
						? "md:grid-cols-[minmax(0,1fr)_var(--lane-panel)]"
						: "md:grid-cols-[var(--lane-panel)_minmax(0,1fr)]"),
			)}
		>
			{media && (
				<div
					className={cn(
						"relative isolate max-md:mb-6 max-md:h-48 md:row-span-3 md:row-start-1",
						right ? "md:col-start-2" : "md:col-start-1",
					)}
				>
					{/* Below `md`: across the page padding to the screen's edges, and down behind the text and
					    a little of the cards. From `md` up: out to the screen's edge, above and below the
					    lane (the section's padding makes room), and on under the lane's fading end next to
					    it, so cards moving out fade into it. */}
					<div
						className={cn(
							// Also through the block's share of the space around it (`--block-space`, from the
							// block list), so rich lanes in a row meet with no gap.
							"absolute -z-10 overflow-hidden max-md:inset-x-[calc(-1*clamp(1rem,4vw,2rem))] max-md:top-[calc(-1*var(--block-space,0px))] max-md:-bottom-36 md:-inset-y-[calc(var(--lane-bleed)+var(--block-space,0px))]",
							// From `md` up the media fades out along an ellipse around the cards' side: furthest
							// into the media at mid-height, curving back towards the top and bottom.
							right
								? "md:-start-[calc(var(--lane-fade)-var(--lane-overlap))] md:-end-(--lane-gutter) md:[mask-image:radial-gradient(ellipse_50%_110%_at_0%_50%,transparent_20%,black_120%),linear-gradient(to_right,transparent,black_12%)] md:[mask-composite:intersect]"
								: "md:-start-(--lane-gutter) md:-end-[calc(var(--lane-fade)-var(--lane-overlap))] md:[mask-image:radial-gradient(ellipse_50%_110%_at_100%_50%,transparent_20%,black_120%),linear-gradient(to_left,transparent,black_12%)] md:[mask-composite:intersect]",
						)}
					>
						<PanelMedia media={media} priority={priority} />
						{/* Below `md`, into the page's white at the bottom: long, and white behind the text. */}
						<div
							aria-hidden="true"
							className="absolute inset-0 bg-linear-to-b from-transparent from-10% via-surface/90 via-60% to-surface md:hidden"
						/>
					</div>
				</div>
			)}
			{hasText && (
				<div
					className={cn(
						// Positioned, so it paints over the media reaching down behind it.
						"relative mb-6 text-center",
						// Centred over the cards: clear of the lane's fading end next to the media.
						media &&
							(right
								? "md:col-start-1 md:row-start-1 md:pe-[calc(var(--lane-fade)-var(--lane-overlap))]"
								: "md:col-start-2 md:row-start-1 md:ps-[calc(var(--lane-fade)-var(--lane-overlap))]"),
					)}
				>
					{block.heading && (
						<h2 id={id} className={blockHeadingClass}>
							{block.heading}
						</h2>
					)}
					{block.text && (
						<p className="mx-auto mt-2 max-w-2xl text-pretty whitespace-pre-line text-ink-muted">
							{block.text}
						</p>
					)}
				</div>
			)}
			<LaneTrack
				cardHeadingLevel={block.heading ? 3 : 2}
				locale={locale}
				designs={block.designs}
				// A background video has no poster to prioritise, so the first cover is the likely LCP.
				priority={priority && media?.type !== "image"}
				panel={media ? (right ? "end" : "start") : undefined}
				centered
				className={cn(
					media &&
						(right
							? "md:col-start-1 md:row-start-2 md:-me-(--lane-overlap)"
							: "md:col-start-2 md:row-start-2 md:-ms-(--lane-overlap)"),
				)}
			/>
			{block.cta && (
				<div
					className={cn(
						// Positioned, so it paints over the media reaching down behind it on phones.
						"relative mt-8 text-center",
						// Centred below the cards, clear of the lane's fading end next to the media.
						media &&
							(right
								? "md:col-start-1 md:row-start-3 md:pe-[calc(var(--lane-fade)-var(--lane-overlap))]"
								: "md:col-start-2 md:row-start-3 md:ps-[calc(var(--lane-fade)-var(--lane-overlap))]"),
					)}
				>
					<Button asChild>
						<a href={block.cta.url}>
							{block.cta.label}
							{isHttpUrl(block.cta.url) && <ExternalLinkIcon size={18} />}
						</a>
					</Button>
				</div>
			)}
			{media && (
				// A soft grey shadow cast upwards from the block's bottom edge, screen-wide (through its
				// share of the space around it): it separates it from the next block, even another rich
				// lane right after it.
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -inset-x-[clamp(1rem,4vw,2rem)] top-[calc(-1*var(--block-space,0px))] bottom-[calc(-1*var(--block-space,0px))] shadow-[inset_0_-28px_28px_-28px_rgb(0_0_0/0.12)] md:-inset-x-(--lane-gutter)"
				/>
			)}
		</Wrapper>
	);
}

/** The image or video behind the panel, cropped to cover it. Videos play muted, on a loop. */
function PanelMedia({ media, priority }: { media: GalleryItem; priority: boolean }) {
	const className = "absolute inset-0 size-full object-cover";
	if (media.type === "image") {
		return (
			<CmsImage
				image={media.image}
				sizes={MEDIA_SIZES}
				loading={priority ? "high" : "lazy"}
				className={cn(className, "bg-surface-muted")}
			/>
		);
	}
	return <BackgroundVideo src={media.src} mime={media.mime} className={className} />;
}

/**
 * A background video: autoplaying, silent, looping forever, without controls, and hidden from
 * assistive technology (it only decorates the block). It plays for every visitor, reduced motion
 * or not, as the owner decided.
 *
 * React leaves `muted` out of server-rendered HTML, and browsers autoplay only muted videos, so
 * the tag is written as HTML: it starts as soon as the page loads, before (or without) JavaScript.
 */
function BackgroundVideo({
	src,
	mime,
	className,
}: {
	src: string;
	mime: string;
	className: string;
}) {
	const html = `<video autoplay muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1" class="${escapeHtml(className)}"><source src="${escapeHtml(src)}" type="${escapeHtml(mime)}"></video>`;
	// The wrapper only holds the tag; `contents` keeps it out of the layout.
	// biome-ignore lint/security/noDangerouslySetInnerHtml: every value is escaped above
	return <div className="contents" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Text safe inside an HTML attribute. */
function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

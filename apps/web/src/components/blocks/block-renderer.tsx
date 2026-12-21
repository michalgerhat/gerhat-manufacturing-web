import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { DesignLaneBlock } from "./design-lane-block";
import { FeatureGridBlock } from "./feature-grid-block";
import { GalleryBlock } from "./gallery-block";
import { HeroBlock } from "./hero-block";
import { ImageBlock } from "./image-block";
import { LargeHeadingBlock } from "./large-heading-block";
import { MediaTextBlock } from "./media-text-block";
import { RichDesignLaneBlock } from "./rich-design-lane-block";
import { RichTextBlock } from "./rich-text-block";
import { SpecsBlock } from "./specs-block";
import { StepsBlock } from "./steps-block";
import { StoreCtaBlock } from "./store-cta-block";
import { VideoBlock } from "./video-block";

export interface BlockRendererProps {
	locale: Locale;
	blocks: Block[];
	/** The page's title, naming a gallery carousel that has no heading of its own. */
	title: string;
	/** The blocks open the page: the first one's media loads with high priority. */
	aboveFold?: boolean;
	/** The design whose page this is (its slug), for the store buttons' analytics event. */
	design?: string;
}

/** One block of any type. Every type in `Block` has a case, checked by the compiler. */
export function BlockView({
	locale,
	block,
	title,
	priority = false,
	design,
}: {
	locale: Locale;
	block: Block;
	title: string;
	priority?: boolean;
	design?: string;
}) {
	switch (block.type) {
		case "hero":
			return <HeroBlock locale={locale} block={block} title={title} priority={priority} />;
		case "rich-text":
			return <RichTextBlock block={block} />;
		case "media-text":
			return <MediaTextBlock locale={locale} block={block} title={title} priority={priority} />;
		case "image":
			return <ImageBlock locale={locale} block={block} title={title} priority={priority} />;
		case "gallery":
			return <GalleryBlock locale={locale} block={block} title={title} priority={priority} />;
		case "video":
			return <VideoBlock locale={locale} block={block} priority={priority} />;
		case "feature-grid":
			return <FeatureGridBlock block={block} />;
		case "specs":
			return <SpecsBlock block={block} />;
		case "store-cta":
			return <StoreCtaBlock locale={locale} block={block} design={design} />;
		case "large-heading":
			return <LargeHeadingBlock block={block} />;
		case "steps":
			return <StepsBlock locale={locale} block={block} title={title} />;
		case "design-lane":
			return <DesignLaneBlock locale={locale} block={block} priority={priority} />;
		case "rich-design-lane":
			return <RichDesignLaneBlock locale={locale} block={block} priority={priority} />;
		case "tab":
			// A divider of a design's body, which `splitTabs` turns into tabs before rendering.
			return null;
		default:
			return block satisfies never;
	}
}

/**
 * CMS blocks in order, with generous space between them. Blocks the CMS sent that can't render
 * were already left out when the data was loaded (`toBlocks`).
 *
 * The space is each block's own: half of it (`--block-space`) above and below every block, so a
 * block can fill its share, as a rich lane's background does (two in a row then meet with no gap).
 * The list's negative margin takes back the halves at its ends, so its outer spacing is the
 * parent's.
 */
export function BlockRenderer({
	locale,
	blocks,
	title,
	aboveFold = false,
	design,
}: BlockRendererProps) {
	return (
		<div className="-my-(--block-space) [--block-space:2rem] sm:[--block-space:2.5rem]">
			{blocks.map((block, index) => (
				// The sticky header covers the top of the screen: with the block's own space above it,
				// `scroll-mt` keeps a block opened by its anchor clear of it.
				<div
					key={block.key}
					id={block.anchor}
					className="scroll-mt-18 lg:scroll-mt-22 py-(--block-space)"
				>
					<BlockView
						locale={locale}
						block={block}
						title={title}
						priority={aboveFold && index === 0}
						design={design}
					/>
				</div>
			))}
		</div>
	);
}

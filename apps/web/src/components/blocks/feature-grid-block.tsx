import type { CSSProperties } from "react";
import { CmsImage } from "#/components/ui/cms-image";
import type { Block } from "#/lib/blocks";
import type { ImageData } from "#/lib/media";
import { BlockSection } from "./block-section";

export interface FeatureGridBlockProps {
	block: Extract<Block, { type: "feature-grid" }>;
}

/**
 * An icon filled with the accent colour, on a light square tile of it: the icon's shape is a mask
 * over an accent-coloured box (as wide as its aspect ratio needs, at most the tile's inner width),
 * so one-colour icons follow the page's accent. The browser fetches a
 * mask from another origin only with CORS, so the media domain must send
 * `Access-Control-Allow-Origin` (infra/README.md); the box stays transparent without it.
 */
function TintedIcon({ icon }: { icon: ImageData }) {
	const style: CSSProperties = {
		maskImage: `url(${JSON.stringify(icon.src)})`,
		aspectRatio: icon.width && icon.height ? icon.width / icon.height : 1,
	};
	return (
		<span
			aria-hidden="true"
			className="mb-4 inline-flex size-16 items-center justify-center bg-accent-soft"
		>
			<span
				data-tinted-icon=""
				className="block h-9 max-w-12 bg-accent [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
				style={style}
			/>
		</span>
	);
}

/**
 * Short features, each with an optional icon (an image from the CMS, often an SVG), a title and a
 * sentence; three, two or one per row. An incomplete last row is centred. An icon is
 * filled with the accent colour on a tile (`TintedIcon`) unless the owner switched that off,
 * then shown in its own colours, 3rem tall. It is decorative: the title says what the feature is.
 */
export function FeatureGridBlock({ block }: FeatureGridBlockProps) {
	// Under the block's h2, or in its place when it has none, so the outline skips no level.
	const ItemHeading = block.heading ? "h3" : "h2";
	return (
		<BlockSection heading={block.heading} headingClassName="text-center">
			<ul className="flex flex-wrap justify-center gap-x-8 gap-y-10">
				{block.items.map((item, index) => (
					<li
						// Titles can repeat; the position is the stable identity.
						// biome-ignore lint/suspicious/noArrayIndexKey: list is static
						key={index}
						className="flex w-full flex-col items-center text-center sm:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]"
					>
						{item.icon && item.tint && <TintedIcon icon={item.icon} />}
						{item.icon && !item.tint && (
							<CmsImage
								image={item.icon}
								alt=""
								sizes="6rem"
								loading="lazy"
								className="mb-4 h-12 w-auto max-w-24 object-contain"
							/>
						)}
						<ItemHeading className="text-lg font-semibold">{item.title}</ItemHeading>
						{item.text && (
							<p className="mt-2 max-w-sm text-pretty whitespace-pre-line text-ink-muted">
								{item.text}
							</p>
						)}
					</li>
				))}
			</ul>
		</BlockSection>
	);
}

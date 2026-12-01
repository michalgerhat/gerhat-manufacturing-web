import type { ComponentType } from "react";
import {
	CheckIcon,
	ClockIcon,
	type IconProps,
	LayersIcon,
	MaterialIcon,
	PrinterIcon,
	RulerIcon,
	StarIcon,
	SupportIcon,
	ToolIcon,
	WeightIcon,
} from "#/icons";
import type { Block, FeatureIcon } from "#/lib/blocks";
import { BlockSection } from "./block-section";

export interface FeatureGridBlockProps {
	block: Extract<Block, { type: "feature-grid" }>;
}

const featureIcons: Record<FeatureIcon, ComponentType<IconProps>> = {
	material: MaterialIcon,
	clock: ClockIcon,
	layers: LayersIcon,
	support: SupportIcon,
	ruler: RulerIcon,
	weight: WeightIcon,
	printer: PrinterIcon,
	tool: ToolIcon,
	check: CheckIcon,
	star: StarIcon,
};

/**
 * Short features, each with an icon, a title and a sentence; three, two or one per row. An
 * incomplete last row is centred.
 */
export function FeatureGridBlock({ block }: FeatureGridBlockProps) {
	// Under the block's h2, or in its place when it has none, so the outline skips no level.
	const ItemHeading = block.heading ? "h3" : "h2";
	return (
		<BlockSection heading={block.heading} headingClassName="text-center">
			<ul className="flex flex-wrap justify-center gap-x-8 gap-y-10">
				{block.items.map((item, index) => {
					const Icon = item.icon ? featureIcons[item.icon] : null;
					return (
						<li
							// Titles can repeat; the position is the stable identity.
							// biome-ignore lint/suspicious/noArrayIndexKey: list is static
							key={index}
							className="flex w-full flex-col items-center text-center sm:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]"
						>
							{Icon && (
								<span className="mb-4 inline-flex size-12 items-center justify-center bg-accent-soft text-accent">
									<Icon size={28} />
								</span>
							)}
							<ItemHeading className="text-lg font-semibold">{item.title}</ItemHeading>
							{item.text && (
								<p className="mt-2 max-w-sm text-pretty whitespace-pre-line text-ink-muted">
									{item.text}
								</p>
							)}
						</li>
					);
				})}
			</ul>
		</BlockSection>
	);
}

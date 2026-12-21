import { useId } from "react";
import { StoreLinks } from "#/components/design/store-links";
import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import { blockHeadingClass } from "./block-section";

export interface StoreCtaBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "store-cta" }>;
	/** The design whose page this is (its slug), for the analytics event. */
	design?: string;
}

/**
 * A call to get the design: an optional heading and sentence, and the store buttons, centred on a
 * panel. Without a heading the panel is still a named region for screen readers.
 */
export function StoreCtaBlock({ locale, block, design }: StoreCtaBlockProps) {
	const id = useId();
	return (
		<section
			aria-labelledby={block.heading ? id : undefined}
			aria-label={block.heading ? undefined : m.design_get({}, { locale })}
			className="flex flex-col items-center bg-surface-muted px-5 py-10 text-center *:first:mt-0 sm:px-12 sm:py-14"
		>
			{block.heading && (
				<h2 id={id} className={blockHeadingClass}>
					{block.heading}
				</h2>
			)}
			{block.text && (
				<p className="mt-3 max-w-2xl text-lg text-pretty whitespace-pre-line text-ink-muted">
					{block.text}
				</p>
			)}
			<StoreLinks
				locale={locale}
				links={block.links}
				design={design}
				className="mt-8 justify-center"
			/>
		</section>
	);
}

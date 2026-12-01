import { useId } from "react";
import { StoreLinks } from "#/components/project/store-links";
import type { Block } from "#/lib/blocks";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import { blockHeadingClass } from "./block-section";

export interface StoreCtaBlockProps {
	locale: Locale;
	block: Extract<Block, { type: "store-cta" }>;
}

/** A call to get the design: a heading, a sentence and the store buttons, centred on a panel. */
export function StoreCtaBlock({ locale, block }: StoreCtaBlockProps) {
	const id = useId();
	return (
		<section
			aria-labelledby={id}
			className="flex flex-col items-center bg-surface-muted px-5 py-10 text-center sm:px-12 sm:py-14"
		>
			<h2 id={id} className={blockHeadingClass}>
				{block.heading ?? m.project_get({}, { locale })}
			</h2>
			{block.text && (
				<p className="mt-3 max-w-2xl text-lg text-pretty whitespace-pre-line text-ink-muted">
					{block.text}
				</p>
			)}
			<StoreLinks locale={locale} links={block.links} className="mt-8 justify-center" />
		</section>
	);
}

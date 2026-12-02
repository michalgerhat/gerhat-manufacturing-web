import type { Locale } from "#/lib/i18n";
import type { DesignCardData } from "#/server/catalog";
import { DesignCard } from "./design-card";

export interface DesignGridProps {
	locale: Locale;
	designs: DesignCardData[];
	/** Card title level: 2 when the grid is the page's listing, 3 under a section heading. */
	headingLevel?: 2 | 3;
	/** Whether the grid starts in the first viewport (first card is the LCP candidate). */
	aboveFold?: boolean;
}

/** Cards that are likely in the first viewport on a wide screen load eagerly; the rest lazily. */
const EAGER_CARDS = 4;

/** Listing grid: 4 columns on wide screens, stepping down to 3, 2 and 1. */
export function DesignGrid({ locale, designs, headingLevel, aboveFold = true }: DesignGridProps) {
	return (
		<ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
			{designs.map((design, index) => (
				<li key={design.slug}>
					<DesignCard
						locale={locale}
						design={design}
						headingLevel={headingLevel}
						imageLoading={
							!aboveFold || index >= EAGER_CARDS ? "lazy" : index === 0 ? "high" : undefined
						}
					/>
				</li>
			))}
		</ul>
	);
}

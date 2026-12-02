import { BlockRenderer } from "#/components/blocks/block-renderer";
import type { Locale } from "#/lib/i18n";
import type { AboutPageData } from "#/server/pages";

export interface AboutPageProps {
	locale: Locale;
	about: AboutPageData;
}

/** The About page: its title as the `h1`, then the owner's blocks. */
export function AboutPage({ locale, about }: AboutPageProps) {
	return (
		<div className="page-container py-8 sm:py-10">
			<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{about.title}</h1>
			{about.blocks.length > 0 && (
				<div className="mt-10 sm:mt-12">
					<BlockRenderer locale={locale} blocks={about.blocks} title={about.title} aboveFold />
				</div>
			)}
		</div>
	);
}

import { BlockRenderer } from "#/components/blocks/block-renderer";
import { HeroBlock } from "#/components/blocks/hero-block";
import type { Locale } from "#/lib/i18n";
import type { AboutPageData } from "#/server/pages";

export interface AboutPageProps {
	locale: Locale;
	about: AboutPageData;
}

/**
 * The About page: built entirely from the owner's blocks, with no title of its own on screen. A
 * leading Hero is the page's heading (`h1`), like on the home page; otherwise the CMS title is a
 * visually hidden `h1`, so the page still has one for screen readers and search engines.
 */
export function AboutPage({ locale, about }: AboutPageProps) {
	const [first, ...rest] = about.blocks;
	const hero = first?.type === "hero" ? first : null;
	const blocks = hero ? rest : about.blocks;
	return (
		<div className="page-container py-10 sm:py-14">
			{!hero && <h1 className="sr-only">{about.title}</h1>}
			<div className="flex flex-col gap-16 sm:gap-20">
				{hero && <HeroBlock locale={locale} block={hero} headingLevel={1} priority />}
				{blocks.length > 0 && (
					<BlockRenderer locale={locale} blocks={blocks} title={about.title} aboveFold={!hero} />
				)}
			</div>
		</div>
	);
}

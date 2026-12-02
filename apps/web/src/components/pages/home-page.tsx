import { BlockRenderer } from "#/components/blocks/block-renderer";
import { blockHeadingClass } from "#/components/blocks/block-section";
import { HeroBlock } from "#/components/blocks/hero-block";
import { CategoryGrid } from "#/components/catalog/category-grid";
import { ProjectGrid } from "#/components/catalog/project-grid";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import type { HomePageData } from "#/server/pages";

export interface HomePageProps {
	locale: Locale;
	siteName: string;
	tagline: string | null;
	home: HomePageData;
}

/**
 * The home page: the CMS hero (its heading is the page's `h1`), featured designs, featured
 * categories, then the owner's blocks. Without a hero the site name and tagline open the page.
 * Sections without content are left out.
 */
export function HomePage({ locale, siteName, tagline, home }: HomePageProps) {
	const { hero } = home;
	return (
		<div className="page-container flex flex-col gap-16 py-10 sm:gap-20 sm:py-14">
			{hero ? (
				<HeroBlock locale={locale} block={hero} headingLevel={1} priority />
			) : (
				<div className="max-w-3xl">
					<h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{siteName}</h1>
					{tagline && <p className="mt-5 text-lg text-pretty text-ink-muted">{tagline}</p>}
				</div>
			)}

			{home.featuredProjects.length > 0 && (
				<section aria-labelledby="home-featured-designs">
					<h2 id="home-featured-designs" className={blockHeadingClass}>
						{m.home_featured_designs({}, { locale })}
					</h2>
					<div className="mt-6">
						<ProjectGrid
							locale={locale}
							projects={home.featuredProjects}
							headingLevel={3}
							aboveFold={!hero}
						/>
					</div>
				</section>
			)}

			{home.featuredCategories.length > 0 && (
				<section aria-labelledby="home-featured-categories">
					<h2 id="home-featured-categories" className={blockHeadingClass}>
						{m.home_featured_categories({}, { locale })}
					</h2>
					<div className="mt-6">
						<CategoryGrid locale={locale} categories={home.featuredCategories} />
					</div>
				</section>
			)}

			{home.blocks.length > 0 && (
				<BlockRenderer locale={locale} blocks={home.blocks} title={siteName} />
			)}
		</div>
	);
}

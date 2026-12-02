import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { blockHeadingClass } from "#/components/blocks/block-section";
import { HeroBlock } from "#/components/blocks/hero-block";
import { CategoryGrid } from "#/components/catalog/category-grid";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import { getHomePage } from "#/server/pages";

const layout = getRouteApi("/$locale");

/** The home page, from the Home single type. */
export const Route = createFileRoute("/$locale/")({
	loader: ({ params }) => getHomePage({ data: params.locale }),
	head: ({ loaderData, matches }) => {
		const layoutMatch = matches.find((candidate) => (candidate.routeId as string) === "/$locale");
		const site = layoutMatch?.loaderData as
			| { siteName?: string; tagline?: string | null }
			| undefined;
		const title = loaderData?.seo.metaTitle ?? site?.siteName;
		const description = loaderData?.seo.metaDescription ?? site?.tagline;
		return {
			meta: [
				...(title ? [{ title }] : []),
				...(description ? [{ name: "description", content: description }] : []),
			],
		};
	},
	component: Home,
});

/**
 * The CMS hero (its heading is the page's `h1`), the owner's blocks (design lanes among them),
 * then the featured categories. Without a hero the site name and tagline open the page. Sections
 * without content are left out.
 */
function Home() {
	const locale = Route.useParams().locale as Locale;
	const { siteName, tagline } = layout.useLoaderData();
	const home = Route.useLoaderData();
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

			{home.blocks.length > 0 && (
				<BlockRenderer locale={locale} blocks={home.blocks} title={siteName} aboveFold={!hero} />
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
		</div>
	);
}

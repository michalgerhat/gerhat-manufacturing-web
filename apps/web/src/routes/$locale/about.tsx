import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { HeroBlock } from "#/components/blocks/hero-block";
import { layoutData, siteOrganizationLd, siteSeo } from "#/lib/head";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { pageHead, pageTitle } from "#/lib/seo";
import { getAboutPage } from "#/server/pages";

/** The About page, from the About single type; 404 without a translation in the locale. */
export const Route = createFileRoute("/$locale/about")({
	loader: async ({ params }) => {
		const data = await getAboutPage({ data: params.locale });
		if (!data) throw notFound();
		return data;
	},
	head: ({ loaderData, match, matches }) => {
		const layout = layoutData(matches);
		if (!loaderData || !layout) return {};
		const locale = match.params.locale as Locale;
		const { seo } = loaderData;
		return pageHead({
			site: siteSeo(layout),
			locale,
			path: paths.about(locale),
			title: pageTitle(seo.metaTitle ?? loaderData.title, layout.siteName),
			description: seo.metaDescription,
			image: seo.image,
			alternates: loaderData.alternateLocales,
			noindex: seo.noindex,
			jsonLd: [siteOrganizationLd(layout)],
		});
	},
	component: About,
});

/**
 * Built entirely from the owner's blocks, with no title of its own on screen. A leading Hero's heading is
 * the page's heading (`h1`), like on the home page; otherwise the CMS title is a visually hidden
 * `h1`, so the page still has one for screen readers and search engines.
 */
function About() {
	const locale = Route.useParams().locale as Locale;
	const about = Route.useLoaderData();
	const [first, ...rest] = about.blocks;
	const hero = first?.type === "hero" ? first : null;
	const blocks = hero ? rest : about.blocks;
	return (
		<div className="page-container py-10 sm:py-14">
			{!hero?.heading && <h1 className="sr-only">{about.title}</h1>}
			<div className="flex flex-col gap-16 sm:gap-20">
				{hero && (
					<div id={hero.anchor} className="scroll-mt-24 lg:scroll-mt-32">
						<HeroBlock locale={locale} block={hero} title={about.title} headingLevel={1} priority />
					</div>
				)}
				{blocks.length > 0 && (
					<BlockRenderer locale={locale} blocks={blocks} title={about.title} aboveFold={!hero} />
				)}
			</div>
		</div>
	);
}

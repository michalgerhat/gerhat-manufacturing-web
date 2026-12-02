import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlockRenderer } from "#/components/blocks/block-renderer";
import { HeroBlock } from "#/components/blocks/hero-block";
import type { Locale } from "#/lib/i18n";
import { getAboutPage } from "#/server/pages";

/** The About page, from the About single type; 404 without a translation in the locale. */
export const Route = createFileRoute("/$locale/about")({
	loader: async ({ params }) => {
		const data = await getAboutPage({ data: params.locale });
		if (!data) throw notFound();
		return data;
	},
	head: ({ loaderData, matches }) => {
		if (!loaderData) return {};
		const layout = matches.find((candidate) => (candidate.routeId as string) === "/$locale");
		const siteName = (layout?.loaderData as { siteName?: string } | undefined)?.siteName;
		const title = loaderData.seo.metaTitle ?? loaderData.title;
		const description = loaderData.seo.metaDescription;
		return {
			meta: [
				{ title: siteName ? `${title} | ${siteName}` : title },
				...(description ? [{ name: "description", content: description }] : []),
			],
		};
	},
	component: About,
});

/**
 * Built entirely from the owner's blocks, with no title of its own on screen. A leading Hero is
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

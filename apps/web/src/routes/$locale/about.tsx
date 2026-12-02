import { createFileRoute, notFound } from "@tanstack/react-router";
import { AboutPage } from "#/components/pages/about-page";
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

function About() {
	const locale = Route.useParams().locale as Locale;
	return <AboutPage locale={locale} about={Route.useLoaderData()} />;
}

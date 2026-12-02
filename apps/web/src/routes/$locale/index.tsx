import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { HomePage } from "#/components/pages/home-page";
import type { Locale } from "#/lib/i18n";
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

function Home() {
	const locale = Route.useParams().locale as Locale;
	const { siteName, tagline } = layout.useLoaderData();
	return (
		<HomePage locale={locale} siteName={siteName} tagline={tagline} home={Route.useLoaderData()} />
	);
}

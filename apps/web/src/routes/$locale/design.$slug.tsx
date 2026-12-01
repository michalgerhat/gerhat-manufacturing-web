import { createFileRoute, notFound } from "@tanstack/react-router";
import { HaloProject } from "#/components/project/halo-project";
import { ProjectDetail } from "#/components/project/project-detail";
import type { Locale } from "#/lib/i18n";
import { getProjectPage } from "#/server/project";

/**
 * A design's page. Standard projects use the fixed template; halo projects render their CMS
 * blocks, or the standard template when none of their blocks can render.
 */
export const Route = createFileRoute("/$locale/design/$slug")({
	loader: async ({ params }) => {
		const data = await getProjectPage({ data: { locale: params.locale, slug: params.slug } });
		if (!data) throw notFound();
		return data;
	},
	head: ({ loaderData, matches }) => {
		if (!loaderData) return {};
		const layout = matches.find((candidate) => (candidate.routeId as string) === "/$locale");
		const siteName = (layout?.loaderData as { siteName?: string } | undefined)?.siteName;
		const title = loaderData.seo.metaTitle ?? loaderData.title;
		const description = loaderData.seo.metaDescription ?? loaderData.excerpt;
		return {
			meta: [
				{ title: siteName ? `${title} | ${siteName}` : title },
				...(description ? [{ name: "description", content: description }] : []),
			],
		};
	},
	component: ProjectPage,
});

function ProjectPage() {
	const locale = Route.useParams().locale as Locale;
	const project = Route.useLoaderData();
	return project.blocks.length > 0 ? (
		<HaloProject locale={locale} project={project} />
	) : (
		<ProjectDetail locale={locale} project={project} />
	);
}

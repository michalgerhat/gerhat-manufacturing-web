import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { Breadcrumbs } from "#/components/catalog/breadcrumbs";
import { Pagination } from "#/components/catalog/pagination";
import { ProjectGrid } from "#/components/catalog/project-grid";
import { SortControl } from "#/components/catalog/sort-control";
import { SubcategoryNav } from "#/components/catalog/subcategory-nav";
import { Markdown } from "#/components/ui/markdown";
import { parsePage, parseSort, type Sort } from "#/lib/catalog";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";
import { getCategoryPage } from "#/server/catalog";

interface CategorySearch {
	sort?: Sort;
	page?: number;
}

/**
 * A category and every design in it and its sub-categories. `?sort=` and `?page=` are optional;
 * invalid values are ignored (default order, page 1).
 */
export const Route = createFileRoute("/$locale/category/$slug")({
	validateSearch: (search: Record<string, unknown>): CategorySearch => ({
		sort: parseSort(search.sort),
		page: parsePage(search.page),
	}),
	loaderDeps: ({ search }) => ({ sort: search.sort, page: search.page }),
	loader: async ({ params, deps }) => {
		const data = await getCategoryPage({
			data: { locale: params.locale, slug: params.slug, ...deps },
		});
		if (!data) throw notFound();
		if ((deps.page ?? 1) !== data.page) {
			throw redirect({
				to: "/$locale/category/$slug",
				params,
				search: { sort: deps.sort, page: data.page > 1 ? data.page : undefined },
			});
		}
		return data;
	},
	head: ({ loaderData, match, matches }) => {
		if (!loaderData) return {};
		const locale = match.params.locale as Locale;
		const { name } = loaderData.category;
		const title =
			loaderData.page > 1
				? m.category_page_title({ name, page: loaderData.page }, { locale })
				: name;
		const layout = matches.find((candidate) => (candidate.routeId as string) === "/$locale");
		const siteName = (layout?.loaderData as { siteName?: string } | undefined)?.siteName;
		return { meta: [{ title: siteName ? `${title} | ${siteName}` : title }] };
	},
	component: CategoryPage,
});

function CategoryPage() {
	const locale = Route.useParams().locale as Locale;
	const { sort } = Route.useSearch();
	const data = Route.useLoaderData();
	const { category } = data;

	const trail = [
		{ name: m.breadcrumbs_home({}, { locale }), href: paths.home(locale) },
		...data.ancestors.map((ancestor) => ({
			name: ancestor.name,
			href: paths.category(locale, ancestor.slug),
		})),
		{ name: category.name, href: paths.category(locale, category.slug, { sort, page: data.page }) },
	];

	return (
		<div className="page-container py-8 sm:py-10">
			<Breadcrumbs locale={locale} items={trail} />
			<h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{category.name}</h1>
			{data.description && data.page === 1 && (
				<Markdown className="mt-4 text-ink-muted" headingLevel={1}>
					{data.description}
				</Markdown>
			)}
			{data.subcategories.length > 0 && (
				<div className="mt-6">
					<SubcategoryNav locale={locale} subcategories={data.subcategories} />
				</div>
			)}

			<div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-4">
				<p className="text-sm text-ink-muted">
					{m.category_count({ count: data.total }, { locale })}
				</p>
				{data.total > 1 && (
					<SortControl locale={locale} action={paths.category(locale, category.slug)} sort={sort} />
				)}
			</div>

			{data.projects.length > 0 ? (
				<div className="mt-6">
					<ProjectGrid locale={locale} projects={data.projects} />
				</div>
			) : (
				<p className="mt-10 text-ink-muted">{m.category_empty({}, { locale })}</p>
			)}

			<div className="mt-10">
				<Pagination
					locale={locale}
					page={data.page}
					pageCount={data.pageCount}
					href={(page) => paths.category(locale, category.slug, { sort, page })}
				/>
			</div>
		</div>
	);
}

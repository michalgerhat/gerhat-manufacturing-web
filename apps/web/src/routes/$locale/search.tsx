import { createFileRoute, getRouteApi, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { DesignGrid } from "#/components/catalog/design-grid";
import { Pagination } from "#/components/catalog/pagination";
import { SubcategoryNav } from "#/components/catalog/subcategory-nav";
import { SearchBox } from "#/components/search/search-box";
import { suggestDesigns } from "#/components/search/suggest";
import { trackEvent } from "#/lib/analytics";
import { parsePage } from "#/lib/catalog";
import { layoutData, siteSeo } from "#/lib/head";
import type { Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { normalizeQuery } from "#/lib/search";
import { pageHead, pageTitle } from "#/lib/seo";
import { m } from "#/paraglide/messages";
import { getSearchPage } from "#/server/search";

const layout = getRouteApi("/$locale");

interface SearchParams {
	q?: string;
	page?: number;
}

/**
 * Search results for `?q=`, best match first, 24 per page (`?page=`). Without a query it shows
 * the search form only. Results pages are `noindex`: they would be thin duplicates of the
 * category pages.
 */
export const Route = createFileRoute("/$locale/search")({
	validateSearch: (search: Record<string, unknown>): SearchParams => ({
		q: normalizeQuery(search.q) || undefined,
		page: parsePage(search.page),
	}),
	loaderDeps: ({ search }) => ({ q: search.q, page: search.page }),
	loader: async ({ params, deps }) => {
		const data = await getSearchPage({ data: { locale: params.locale, ...deps } });
		if ((deps.page ?? 1) !== data.page) {
			throw redirect({
				to: "/$locale/search",
				params,
				search: { q: deps.q, page: data.page > 1 ? data.page : undefined },
			});
		}
		return data;
	},
	head: ({ loaderData, match, matches }) => {
		const layout = layoutData(matches);
		if (!layout) return { meta: [{ name: "robots", content: "noindex" }] };
		const locale = match.params.locale as Locale;
		const title = loaderData?.query
			? m.search_page_title({ query: loaderData.query }, { locale })
			: m.search_title({}, { locale });
		return pageHead({
			site: siteSeo(layout),
			locale,
			path: paths.search(locale, { q: loaderData?.query, page: loaderData?.page }),
			title: pageTitle(title, layout.siteName),
			noindex: true,
		});
	},
	component: SearchPage,
});

/** The query last counted as a search (`SearchPage`). */
let lastCountedQuery: string | null = null;

/** Whether this page load opened these results again: Back, Forward or a reload. */
function reopenedResults(): boolean {
	const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
	return (load?.type === "back_forward" || load?.type === "reload") && load.name === location.href;
}

function SearchPage() {
	const locale = Route.useParams().locale as Locale;
	const data = Route.useLoaderData();
	const { menu } = layout.useLoaderData();
	const { query } = data;
	// What the visitor typed, even when too short to search, so the field doesn't look emptied.
	const typed = Route.useSearch().q ?? "";

	// Counted in Umami with the query's length and the number of results, never its text. The same
	// query again right after isn't another search: coming back to the results (Back from a
	// design, which the design cards' plain links may load anew), reloading them, switching their
	// language, or their later pages.
	useEffect(() => {
		if (!query || data.page !== 1 || lastCountedQuery === query) return;
		lastCountedQuery = query;
		if (reopenedResults()) return;
		trackEvent("search", { query_length: [...query].length, results: data.total, locale });
	}, [locale, query, data.page, data.total]);

	return (
		<div className="page-container py-8 sm:py-10">
			<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
				{m.search_title({}, { locale })}
			</h1>
			{/* Suggestions float over the results. Keyed so a new query resets the field. */}
			<SearchBox
				key={typed}
				locale={locale}
				suggest={suggestDesigns}
				suggestions="overlay"
				defaultQuery={typed}
				className="mt-6 max-w-xl"
			/>

			{!query ? (
				<p className="mt-6 text-ink-muted">{m.search_empty({}, { locale })}</p>
			) : data.total === 0 ? (
				<div className="mt-8">
					<p className="text-ink-muted">{m.search_no_results({ query }, { locale })}</p>
					{menu.length > 0 && (
						<div className="mt-6">
							<SubcategoryNav
								locale={locale}
								subcategories={menu}
								label={m.not_found_browse({}, { locale })}
							/>
						</div>
					)}
				</div>
			) : (
				<>
					<p className="mt-8 border-b border-line pb-4 text-sm text-ink-muted">
						{m.search_results_count({ count: data.total, query }, { locale })}
					</p>
					<div className="mt-6">
						<DesignGrid locale={locale} designs={data.designs} />
					</div>
					<div className="mt-10">
						<Pagination
							locale={locale}
							page={data.page}
							pageCount={data.pageCount}
							href={(page) => paths.search(locale, { q: query, page })}
						/>
					</div>
				</>
			)}
		</div>
	);
}

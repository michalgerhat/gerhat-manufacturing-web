import interLatinExt from "@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import {
	createFileRoute,
	notFound,
	Outlet,
	rootRouteId,
	useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "#/components/layout/site-footer";
import { SiteHeader } from "#/components/layout/site-header";
import { StatusPage } from "#/components/layout/status-page";
import { isLocale, type Locale } from "#/lib/i18n";
import { useActiveCategories } from "#/lib/use-active-categories";
import { useLanguageHrefs } from "#/lib/use-language-hrefs";
import { m } from "#/paraglide/messages";
import { getLayoutData, type LayoutData } from "#/server/layout";

/** Every page lives under a locale prefix: `/en/…`, `/cs/…`. */
export const Route = createFileRoute("/$locale")({
	beforeLoad: ({ params }) => {
		// The root renders this 404: there is no locale layout without a valid locale.
		if (!isLocale(params.locale)) throw notFound({ routeId: rootRouteId });
		return { locale: params.locale };
	},
	loader: ({ context }) => getLayoutData({ data: context.locale }),
	head: ({ loaderData, params }) => ({
		meta: loaderData ? [{ title: loaderData.siteName }] : [],
		// Start fetching Inter with the HTML instead of after the CSS, so it is usually there for
		// the first paint. Czech text also needs the latin-ext subset (č, ř, ž…).
		links: [interLatin, ...(params.locale === "cs" ? [interLatinExt] : [])].map((href) => ({
			rel: "preload",
			href,
			as: "font",
			type: "font/woff2",
			crossOrigin: "anonymous",
		})),
	}),
	component: () => (
		<LocaleLayout>
			<Outlet />
		</LocaleLayout>
	),
	// Unknown paths inside a locale: the layout above stays and this fills its outlet.
	notFoundComponent: () => (
		<StatusPage
			locale={Route.useParams().locale as Locale}
			kind="not-found"
			// Undefined while the layout's own data failed to load.
			categories={(Route.useLoaderData() as LayoutData | undefined)?.menu ?? []}
		/>
	),
});

function LocaleLayout({ children }: { children: ReactNode }) {
	const locale = Route.useParams().locale as Locale;
	const data = Route.useLoaderData();
	const currentPath = useRouterState({ select: (state) => state.location.pathname });
	const languageHrefs = useLanguageHrefs();
	const activeCategories = useActiveCategories();

	return (
		<>
			<a
				href="#main"
				className="focus-ring sr-only z-50 rounded-md bg-surface px-4 py-3 font-medium focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:shadow-popover"
			>
				{m.skip_to_content({}, { locale })}
			</a>
			<SiteHeader
				locale={locale}
				siteName={data.siteName}
				logo={data.logo}
				menu={data.menu}
				currentPath={currentPath}
				activeCategories={activeCategories}
				languageHrefs={languageHrefs}
				hasAbout={data.hasAbout}
			/>
			<main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
				{children}
			</main>
			<SiteFooter
				locale={locale}
				siteName={data.siteName}
				tagline={data.tagline}
				contactEmail={data.contactEmail}
				socials={data.socials}
				menu={data.menu}
				hasAbout={data.hasAbout}
				year={new Date().getFullYear()}
			/>
		</>
	);
}

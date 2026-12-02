import { createRootRoute, HeadContent, Scripts, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import faviconUrl from "#/assets/brand/favicon.svg?url";
import { StatusPage } from "#/components/layout/status-page";
import { type AnalyticsConfig, trackerAttributes, UMAMI_CONFIG_SCRIPT } from "#/lib/analytics";
import { layoutData } from "#/lib/head";
import { useLocale } from "#/lib/use-locale";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: "Gerhat Manufacturing" },
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			// The owner's thick-line logo (drawn for small sizes) on a white rounded square, so it shows
			// on dark browser tabs too. With an icon declared, browsers don't ask for /favicon.ico.
			{ rel: "icon", type: "image/svg+xml", href: faviconUrl },
		],
	}),
	shellComponent: RootDocument,
	// Paths outside a valid locale (`/xx/…`). Inside a locale, `/$locale` renders its own 404.
	notFoundComponent: () => (
		<main id="main">
			<StatusPage locale={useLocale()} kind="not-found" />
		</main>
	),
	errorComponent: () => (
		<main id="main">
			<StatusPage locale={useLocale()} kind="error" />
		</main>
	),
});

function RootDocument({ children }: { children: ReactNode }) {
	const locale = useLocale();
	const analytics = useAnalyticsConfig();
	// Marks the page as hydrated (effects run once the whole tree is), for e2e tests that must
	// not act before React's event handlers are attached.
	useEffect(() => {
		document.documentElement.dataset.hydrated = "";
	}, []);
	return (
		<html lang={locale}>
			<head>
				<HeadContent />
				{analytics && (
					<>
						{/* Inline, so it is set before the tracker runs. */}
						{/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own constant */}
						<script dangerouslySetInnerHTML={{ __html: UMAMI_CONFIG_SCRIPT }} />
						<script {...trackerAttributes(analytics)} />
					</>
				)}
			</head>
			<body className="flex min-h-dvh flex-col">
				{children}
				<Scripts />
			</body>
		</html>
	);
}

/**
 * Umami's settings from the locale layout's data (`server/analytics.server.ts`). Pages outside a
 * locale (the root 404) have none and load no tracker. Selected as strings, so a new layout
 * object after a client-side navigation doesn't re-render the tags.
 */
function useAnalyticsConfig(): AnalyticsConfig | null {
	const websiteId = useRouterState({ select: (state) => layoutAnalytics(state)?.websiteId });
	const domain = useRouterState({ select: (state) => layoutAnalytics(state)?.domain ?? null });
	return websiteId ? { websiteId, domain } : null;
}

const layoutAnalytics = (state: { matches: { routeId: unknown; loaderData?: unknown }[] }) =>
	(layoutData(state.matches) ?? null)?.analytics;

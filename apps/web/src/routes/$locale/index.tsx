import { createFileRoute, getRouteApi } from "@tanstack/react-router";

const layout = getRouteApi("/$locale");

/** Placeholder home until increment 07 builds the real one from the Home single type. */
export const Route = createFileRoute("/$locale/")({ component: Home });

function Home() {
	const { siteName, tagline } = layout.useLoaderData();
	return (
		<div className="page-container py-16">
			<h1 className="text-4xl font-semibold tracking-tight">{siteName}</h1>
			{tagline && <p className="mt-4 text-lg text-ink-muted">{tagline}</p>}
		</div>
	);
}

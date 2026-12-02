import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { PrivacyPage } from "#/components/pages/privacy-page";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

const layout = getRouteApi("/$locale");

/** The privacy note: what the site stores and loads. Its text is in the UI messages. */
export const Route = createFileRoute("/$locale/privacy")({
	head: ({ match, matches }) => {
		const locale = match.params.locale as Locale;
		const layoutMatch = matches.find((candidate) => (candidate.routeId as string) === "/$locale");
		const siteName = (layoutMatch?.loaderData as { siteName?: string } | undefined)?.siteName;
		const title = m.privacy_title({}, { locale });
		return { meta: [{ title: siteName ? `${title} | ${siteName}` : title }] };
	},
	component: Privacy,
});

function Privacy() {
	const locale = Route.useParams().locale as Locale;
	const { contactEmail } = layout.useLoaderData();
	return <PrivacyPage locale={locale} contactEmail={contactEmail} />;
}

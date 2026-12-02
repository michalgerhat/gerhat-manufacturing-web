import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { MailIcon } from "#/icons";
import { layoutData, siteSeo } from "#/lib/head";
import { LOCALES, type Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { pageHead, pageTitle } from "#/lib/seo";
import { m } from "#/paraglide/messages";

const layout = getRouteApi("/$locale");

/** The privacy note: what the site stores and loads. Its text is in the UI messages. */
export const Route = createFileRoute("/$locale/privacy")({
	head: ({ match, matches }) => {
		const layout = layoutData(matches);
		if (!layout) return {};
		const locale = match.params.locale as Locale;
		return pageHead({
			site: siteSeo(layout),
			locale,
			path: paths.privacy(locale),
			title: pageTitle(m.privacy_title({}, { locale }), layout.siteName),
			description: m.privacy_intro({}, { locale }),
			alternates: LOCALES,
		});
	},
	component: Privacy,
});

const headingClass = "mt-10 text-xl font-semibold tracking-tight";
const textClass = "mt-3 text-pretty text-ink-muted";

/**
 * Linked from the footer. It describes what the code does (the one cookie, the visit statistics,
 * the video façade), so its text lives with the code in the UI messages rather than in the CMS.
 * The contact section is left out without a contact email.
 */
function Privacy() {
	const locale = Route.useParams().locale as Locale;
	const { contactEmail } = layout.useLoaderData();
	return (
		<div className="page-container py-8 sm:py-10">
			<div className="max-w-prose">
				<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
					{m.privacy_title({}, { locale })}
				</h1>
				<p className="mt-4 text-lg text-pretty text-ink-muted">{m.privacy_intro({}, { locale })}</p>

				<h2 className={headingClass}>{m.privacy_cookies_heading({}, { locale })}</h2>
				<p className={textClass}>{m.privacy_cookies_text({}, { locale })}</p>

				<h2 className={headingClass}>{m.privacy_analytics_heading({}, { locale })}</h2>
				<p className={textClass}>{m.privacy_analytics_text({}, { locale })}</p>
				<p className={textClass}>{m.privacy_analytics_events({}, { locale })}</p>

				<h2 className={headingClass}>{m.privacy_videos_heading({}, { locale })}</h2>
				<p className={textClass}>{m.privacy_videos_text({}, { locale })}</p>

				{contactEmail && (
					<>
						<h2 className={headingClass}>{m.privacy_contact_heading({}, { locale })}</h2>
						<p className={textClass}>{m.privacy_contact_text({}, { locale })}</p>
						<a
							href={`mailto:${contactEmail}`}
							className="focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm font-medium break-all text-accent-strong underline underline-offset-4 hover:no-underline pointer-fine:min-h-8"
						>
							<MailIcon size={18} className="shrink-0" />
							{contactEmail}
						</a>
					</>
				)}
			</div>
		</div>
	);
}

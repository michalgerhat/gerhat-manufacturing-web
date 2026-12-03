import { createFileRoute } from "@tanstack/react-router";
import { layoutData, siteSeo } from "#/lib/head";
import { LOCALES, type Locale } from "#/lib/i18n";
import { paths } from "#/lib/paths";
import { pageHead, pageTitle } from "#/lib/seo";
import { m } from "#/paraglide/messages";

/** The site's public source code, linked from the disclosure. */
const SOURCE_URL = "https://github.com/michalgerhat/gerhat-manufacturing-web";

/** The AI disclosure: what was built with AI and what is made by hand. Its text is in the UI messages. */
export const Route = createFileRoute("/$locale/ai-disclosure")({
	head: ({ match, matches }) => {
		const layout = layoutData(matches);
		if (!layout) return {};
		const locale = match.params.locale as Locale;
		return pageHead({
			site: siteSeo(layout),
			locale,
			path: paths.aiDisclosure(locale),
			title: pageTitle(m.ai_title({}, { locale }), layout.siteName),
			description: `${m.ai_built_text({}, { locale })} ${m.ai_handmade_text({}, { locale })}`,
			alternates: LOCALES,
		});
	},
	component: AiDisclosure,
});

const headingClass = "mt-10 text-xl font-semibold tracking-tight";
const textClass = "mt-3 text-pretty text-ink-muted";

/** Linked from the footer next to Privacy. Like Privacy, it describes the site itself, not CMS content. */
function AiDisclosure() {
	const locale = Route.useParams().locale as Locale;
	return (
		<div className="page-container py-8 sm:py-10">
			<div className="max-w-prose">
				<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
					{m.ai_title({}, { locale })}
				</h1>

				<h2 className={headingClass}>{m.ai_built_heading({}, { locale })}</h2>
				<p className={textClass}>
					{m.ai_built_text({}, { locale })} {m.ai_code_text({}, { locale })}{" "}
					<a
						href={SOURCE_URL}
						rel="noopener noreferrer"
						className="focus-ring rounded-sm font-medium text-accent-strong underline underline-offset-4 hover:no-underline"
					>
						{m.ai_code_link({}, { locale })}
					</a>
					.
				</p>

				<h2 className={headingClass}>{m.ai_handmade_heading({}, { locale })}</h2>
				<p className={textClass}>{m.ai_handmade_text({}, { locale })}</p>
				<p className={textClass}>{m.ai_contact_text({}, { locale })}</p>
			</div>
		</div>
	);
}

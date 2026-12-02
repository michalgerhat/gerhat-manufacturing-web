import { MailIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface PrivacyPageProps {
	locale: Locale;
	/** Where to send privacy questions; the section is left out without one. */
	contactEmail: string | null;
}

const headingClass = "mt-10 text-xl font-semibold tracking-tight";
const textClass = "mt-3 text-pretty text-ink-muted";

/**
 * The privacy note linked from the footer. It describes what the code does (the one cookie, the
 * video façade), so its text lives with the code in the UI messages rather than in the CMS.
 */
export function PrivacyPage({ locale, contactEmail }: PrivacyPageProps) {
	return (
		<div className="page-container py-8 sm:py-10">
			<div className="max-w-prose">
				<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
					{m.privacy_title({}, { locale })}
				</h1>
				<p className="mt-4 text-lg text-pretty text-ink-muted">{m.privacy_intro({}, { locale })}</p>

				<h2 className={headingClass}>{m.privacy_cookies_heading({}, { locale })}</h2>
				<p className={textClass}>{m.privacy_cookies_text({}, { locale })}</p>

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

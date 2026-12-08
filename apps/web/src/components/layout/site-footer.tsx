import type { SharedSocialLink } from "@gerhat/cms-types";
import { LinkIcon, MailIcon, PinIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";

export interface SiteFooterProps {
	locale: Locale;
	siteName: string;
	tagline: string | null;
	contactEmail: string | null;
	/** Postal address, shown line by line as entered. */
	contactAddress: string | null;
	socials: Pick<SharedSocialLink, "id" | "platform" | "url">[];
	menu: MenuItem[];
	/** Whether the About page exists in this locale. */
	hasAbout: boolean;
	year: number;
}

const headingClass = "text-sm font-semibold text-ink";
const linkClass =
	"focus-ring inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-ink-muted underline-offset-4 hover:text-accent-strong hover:underline pointer-fine:min-h-8";

export function SiteFooter({
	locale,
	siteName,
	tagline,
	contactEmail,
	contactAddress,
	socials,
	menu,
	hasAbout,
	year,
}: SiteFooterProps) {
	const hasContact = Boolean(contactEmail || contactAddress);
	// Without categories, the brand spans two columns: the first row of the two-column layout, with
	// Contact and Follow side by side below it, and the left half on wide screens, with Contact and
	// Follow in the right-hand columns (a lone one at the end).
	const firstEnd =
		menu.length > 0 ? "" : hasContact && socials.length > 0 ? "lg:col-start-3" : "lg:col-start-4";
	return (
		<footer className="mt-auto border-t border-line bg-surface-muted">
			<div className="page-container grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
				<div className={menu.length > 0 ? undefined : "sm:col-span-2"}>
					<p className="text-lg font-semibold tracking-tight">{siteName}</p>
					{tagline && (
						<p
							className={`mt-2 text-sm text-ink-muted ${menu.length > 0 ? "max-w-xs" : "max-w-xl"}`}
						>
							{tagline}
						</p>
					)}
				</div>
				{menu.length > 0 && (
					<nav aria-labelledby="footer-categories">
						<h2 id="footer-categories" className={headingClass}>
							{m.footer_categories({}, { locale })}
						</h2>
						<ul className="mt-3 grid gap-1">
							{menu.map((item) => (
								<li key={item.slug}>
									<a href={paths.category(locale, item.slug)} className={linkClass}>
										{item.name}
									</a>
								</li>
							))}
						</ul>
					</nav>
				)}
				{hasContact && (
					<div className={firstEnd}>
						<h2 className={headingClass}>{m.footer_contact({}, { locale })}</h2>
						<address className="mt-3 grid gap-1 not-italic">
							{contactEmail && (
								<a href={`mailto:${contactEmail}`} className={`${linkClass} break-all`}>
									<MailIcon size={18} className="shrink-0" />
									{contactEmail}
								</a>
							)}
							{contactAddress && (
								<p className="flex gap-2 py-1 text-sm text-ink-muted">
									<PinIcon size={18} className="mt-0.5 shrink-0" />
									<span className="whitespace-pre-line [overflow-wrap:anywhere]">
										{contactAddress}
									</span>
								</p>
							)}
						</address>
					</div>
				)}
				{socials.length > 0 && (
					<div className={hasContact ? undefined : firstEnd}>
						<h2 className={headingClass}>{m.footer_follow({}, { locale })}</h2>
						<ul className="mt-3 grid gap-1">
							{socials.map((social) => (
								<li key={social.id}>
									<a href={social.url} rel="me noopener" className={linkClass}>
										<LinkIcon size={18} className="shrink-0" />
										{social.platform}
									</a>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
			<div className="border-t border-line">
				<div className="page-container flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
					<p className="text-sm text-ink-muted">
						{m.footer_copyright({ year: String(year), siteName }, { locale })}
					</p>
					<nav aria-label={m.footer_site({}, { locale })}>
						<ul className="flex flex-wrap gap-x-6">
							{hasAbout && (
								<li>
									<a href={paths.about(locale)} className={linkClass}>
										{m.about_link({}, { locale })}
									</a>
								</li>
							)}
							<li>
								<a href={paths.privacy(locale)} className={linkClass}>
									{m.privacy_link({}, { locale })}
								</a>
							</li>
							<li>
								<a href={paths.aiDisclosure(locale)} className={linkClass}>
									{m.ai_title({}, { locale })}
								</a>
							</li>
						</ul>
					</nav>
				</div>
			</div>
		</footer>
	);
}

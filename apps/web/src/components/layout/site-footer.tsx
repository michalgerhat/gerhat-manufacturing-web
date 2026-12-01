import type { SharedSocialLink } from "@gerhat/cms-types";
import { LinkIcon, MailIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import type { MenuItem } from "#/lib/menu";
import { paths } from "#/lib/paths";
import { m } from "#/paraglide/messages";

export interface SiteFooterProps {
	locale: Locale;
	siteName: string;
	tagline: string | null;
	contactEmail: string | null;
	socials: Pick<SharedSocialLink, "id" | "platform" | "url">[];
	menu: MenuItem[];
	year: number;
}

const platformNames: Record<SharedSocialLink["platform"], string> = {
	instagram: "Instagram",
	facebook: "Facebook",
	youtube: "YouTube",
	tiktok: "TikTok",
	x: "X",
	threads: "Threads",
	bluesky: "Bluesky",
	printables: "Printables",
	makerworld: "MakerWorld",
	github: "GitHub",
	linkedin: "LinkedIn",
	other: "Web",
};

const headingClass = "text-sm font-semibold text-ink";
const linkClass =
	"focus-ring inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline pointer-fine:min-h-8";

export function SiteFooter({
	locale,
	siteName,
	tagline,
	contactEmail,
	socials,
	menu,
	year,
}: SiteFooterProps) {
	return (
		<footer className="mt-auto border-t border-line bg-surface-muted">
			<div className="page-container grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
				<div>
					<p className="text-lg font-semibold tracking-tight">{siteName}</p>
					{tagline && <p className="mt-2 max-w-xs text-sm text-ink-muted">{tagline}</p>}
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
				{contactEmail && (
					<div>
						<h2 className={headingClass}>{m.footer_contact({}, { locale })}</h2>
						<a href={`mailto:${contactEmail}`} className={`${linkClass} mt-3 break-all`}>
							<MailIcon size={18} className="shrink-0" />
							{contactEmail}
						</a>
					</div>
				)}
				{socials.length > 0 && (
					<div>
						<h2 className={headingClass}>{m.footer_follow({}, { locale })}</h2>
						<ul className="mt-3 grid gap-1">
							{socials.map((social) => (
								<li key={social.id}>
									<a href={social.url} rel="me noopener" className={linkClass}>
										<LinkIcon size={18} className="shrink-0" />
										{platformNames[social.platform]}
									</a>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
			<div className="border-t border-line">
				<p className="page-container py-6 text-sm text-ink-muted">
					{m.footer_copyright({ year: String(year), siteName }, { locale })}
				</p>
			</div>
		</footer>
	);
}

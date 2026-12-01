import { LanguageIcon } from "#/icons";
import { cn } from "#/lib/cn";
import { LOCALES, type Locale, localeCookie } from "#/lib/i18n";
import { m } from "#/paraglide/messages";

export interface LanguageSwitchProps {
	locale: Locale;
	/** Where each locale's link goes: the same page in that locale, or its home without a translation. */
	hrefs: Record<Locale, string>;
	className?: string;
}

/**
 * Links to the other language versions. Each link is a full page load, so the new document
 * gets its own `lang`. Clicking stores the choice in the `lang` cookie, which `/` reads.
 */
export function LanguageSwitch({ locale, hrefs, className }: LanguageSwitchProps) {
	return (
		<ul
			aria-label={m.language_switch({}, { locale })}
			className={cn("flex items-center gap-1", className)}
		>
			{LOCALES.filter((target) => target !== locale).map((target) => (
				<li key={target}>
					<a
						href={hrefs[target]}
						hrefLang={target}
						lang={target}
						onClick={() => {
							// biome-ignore lint/suspicious/noDocumentCookie: one preference cookie; the Cookie Store API is not Baseline yet.
							document.cookie = localeCookie(target, location.protocol === "https:");
						}}
						className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
					>
						<LanguageIcon size={20} />
						{m.language_name({}, { locale: target })}
					</a>
				</li>
			))}
		</ul>
	);
}

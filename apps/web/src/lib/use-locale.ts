import { useParams } from "@tanstack/react-router";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./i18n";

/** The locale of the current route, or the default locale outside `/$locale` (e.g. a 404 for `/xx`). */
export function useLocale(): Locale {
	const { locale } = useParams({ strict: false }) as { locale?: string };
	return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

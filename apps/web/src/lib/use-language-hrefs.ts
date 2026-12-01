import { useMatches, useRouterState } from "@tanstack/react-router";
import { LOCALES, type Locale, switchLocalePath } from "./i18n";
import { paths } from "./paths";

/**
 * Loader data a route can return to tell the language switcher which locales the page exists
 * in. Without it, the page is assumed to exist in every locale.
 */
export interface LocaleAvailability {
	availableLocales: Locale[];
}

function availability(loaderData: unknown): Locale[] | undefined {
	if (typeof loaderData === "object" && loaderData !== null && "availableLocales" in loaderData) {
		return (loaderData as LocaleAvailability).availableLocales;
	}
	return undefined;
}

/**
 * Language switcher targets: the current path and query in each locale, or that locale's home
 * when the deepest route that reports availability says the page has no translation there.
 */
export function useLanguageHrefs(): Record<Locale, string> {
	const location = useRouterState({ select: (state) => state.location });
	const available = useMatches({
		select: (matches) => matches.map((match) => availability(match.loaderData)).findLast(Boolean),
	});
	const path = location.pathname + (location.searchStr ?? "");
	return Object.fromEntries(
		LOCALES.map((target) => [
			target,
			!available || available.includes(target)
				? switchLocalePath(path, target)
				: paths.home(target),
		]),
	) as Record<Locale, string>;
}

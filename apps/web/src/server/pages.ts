import { createServerFn } from "@tanstack/react-start";
import { isLocale, type Locale } from "#/lib/i18n";
import { loadAboutPage, loadHomePage } from "./pages.server";

export type { AboutPageData, CategoryCardData, HomePageData, PageSeo } from "./pages.server";

const validateLocale = (locale: unknown): Locale => {
	if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
	return locale;
};

export const getHomePage = createServerFn({ method: "GET" })
	.validator(validateLocale)
	.handler(({ data: locale }) => loadHomePage(locale));

export const getAboutPage = createServerFn({ method: "GET" })
	.validator(validateLocale)
	.handler(({ data: locale }) => loadAboutPage(locale));

import { createServerFn } from "@tanstack/react-start";
import { isLocale, type Locale } from "#/lib/i18n";
import { type LayoutData, loadLayoutData } from "./layout.server";
import { siteOrigin } from "./seo.server";

export type { LayoutData };

/** Layout data plus the site's public origin, for canonical URLs and structured data. */
export type LayoutPageData = LayoutData & { origin: string };

export const getLayoutData = createServerFn({ method: "GET" })
	.validator((locale: unknown): Locale => {
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		return locale;
	})
	.handler(
		async ({ data: locale }): Promise<LayoutPageData> => ({
			...(await loadLayoutData(locale)),
			origin: siteOrigin(),
		}),
	);

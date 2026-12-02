import { createServerFn } from "@tanstack/react-start";
import type { AnalyticsConfig } from "#/lib/analytics";
import { isLocale, type Locale } from "#/lib/i18n";
import { analyticsConfig } from "./analytics.server";
import { type LayoutData, loadLayoutData } from "./layout.server";
import { siteOrigin } from "./seo.server";

export type { LayoutData };

/**
 * Layout data plus the site's public origin (canonical URLs, structured data) and the analytics
 * settings (null: no tracker).
 */
export type LayoutPageData = LayoutData & { origin: string; analytics: AnalyticsConfig | null };

export const getLayoutData = createServerFn({ method: "GET" })
	.validator((locale: unknown): Locale => {
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		return locale;
	})
	.handler(
		async ({ data: locale }): Promise<LayoutPageData> => ({
			...(await loadLayoutData(locale)),
			origin: siteOrigin(),
			analytics: analyticsConfig(),
		}),
	);

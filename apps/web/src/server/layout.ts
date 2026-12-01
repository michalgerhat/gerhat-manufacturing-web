import { createServerFn } from "@tanstack/react-start";
import { isLocale, type Locale } from "#/lib/i18n";
import { loadLayoutData } from "./layout.server";

export type { LayoutData } from "./layout.server";

export const getLayoutData = createServerFn({ method: "GET" })
	.validator((locale: unknown): Locale => {
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		return locale;
	})
	.handler(({ data: locale }) => loadLayoutData(locale));

import { createServerFn } from "@tanstack/react-start";
import { isLocale, type Locale } from "#/lib/i18n";
import { loadDesignPage } from "./design.server";

export type { DesignPageData, DetailsPosition, StoreLink } from "./design.server";

export const getDesignPage = createServerFn({ method: "GET" })
	.validator((input: unknown): { locale: Locale; slug: string } => {
		const { locale, slug } = (input ?? {}) as Record<string, unknown>;
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		if (typeof slug !== "string" || slug === "") throw new Error("Missing design slug");
		return { locale, slug };
	})
	.handler(({ data }) => loadDesignPage(data));

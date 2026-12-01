import { createServerFn } from "@tanstack/react-start";
import { isLocale, type Locale } from "#/lib/i18n";
import { loadProjectPage } from "./project.server";

export type { ProjectPageData, StoreLink } from "./project.server";

export const getProjectPage = createServerFn({ method: "GET" })
	.validator((input: unknown): { locale: Locale; slug: string } => {
		const { locale, slug } = (input ?? {}) as Record<string, unknown>;
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		if (typeof slug !== "string" || slug === "") throw new Error("Missing project slug");
		return { locale, slug };
	})
	.handler(({ data }) => loadProjectPage(data));

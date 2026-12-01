import { createServerFn } from "@tanstack/react-start";
import { parsePage, parseSort } from "#/lib/catalog";
import { isLocale } from "#/lib/i18n";
import { type CategoryPageQuery, loadCategoryPage } from "./catalog.server";

export type { CategoryLink, CategoryPageData, ProjectCardData } from "./catalog.server";

export const getCategoryPage = createServerFn({ method: "GET" })
	.validator((input: unknown): CategoryPageQuery => {
		const { locale, slug, sort, page } = (input ?? {}) as Record<string, unknown>;
		if (!isLocale(locale)) throw new Error(`Unsupported locale: ${String(locale)}`);
		if (typeof slug !== "string" || slug === "") throw new Error("Missing category slug");
		return { locale, slug, sort: parseSort(sort), page: parsePage(page) };
	})
	.handler(({ data }) => loadCategoryPage(data));

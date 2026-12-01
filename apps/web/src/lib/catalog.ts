/**
 * Category listing logic: category tree walks, de-duplication, locale-aware sorting and
 * pagination. Pure functions; the server loader feeds them CMS data.
 */

export const SORTS = ["name-asc", "name-desc"] as const;
/** A listing order the visitor picked. `undefined` is the default order (`sortIndex`). */
export type Sort = (typeof SORTS)[number];

export const PAGE_SIZE = 24;

/** Category structure from the default locale, which owns the shared relations. */
export interface CategoryNode {
	documentId: string;
	slug: string;
	order: number | null;
	parent?: { documentId: string } | null;
}

/** A valid `sort` search param, or `undefined` (default order) for anything else. */
export function parseSort(value: unknown): Sort | undefined {
	return (SORTS as readonly unknown[]).includes(value) ? (value as Sort) : undefined;
}

/** A valid `page` search param (integer ≥ 2), or `undefined` for page 1 and anything invalid. */
export function parsePage(value: unknown): number | undefined {
	const page = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
	return typeof page === "number" && Number.isSafeInteger(page) && page >= 2 ? page : undefined;
}

/** The category and all categories below it, at any depth. Safe against cycles in bad data. */
export function descendantIds(categories: readonly CategoryNode[], rootId: string): Set<string> {
	const ids = new Set([rootId]);
	for (const id of ids) {
		for (const category of categories) {
			if (category.parent?.documentId === id) ids.add(category.documentId);
		}
	}
	return ids;
}

/** The ancestors of a category, from the top level down to its parent. Safe against cycles. */
export function ancestorsOf(categories: readonly CategoryNode[], id: string): CategoryNode[] {
	const byId = new Map(categories.map((category) => [category.documentId, category]));
	const chain: CategoryNode[] = [];
	const seen = new Set([id]);
	let parentId = byId.get(id)?.parent?.documentId;
	while (parentId && !seen.has(parentId)) {
		const parent = byId.get(parentId);
		if (!parent) break;
		seen.add(parentId);
		chain.unshift(parent);
		parentId = parent.parent?.documentId;
	}
	return chain;
}

/** Direct children of a category, by `order` (missing last), then slug. */
export function childrenOf(categories: readonly CategoryNode[], id: string): CategoryNode[] {
	return categories
		.filter((category) => category.parent?.documentId === id)
		.toSorted(
			(a, b) =>
				(a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) ||
				a.slug.localeCompare(b.slug),
		);
}

/**
 * Projects in any of the given categories, each once: an item in both a parent and a child
 * category, or listed twice by the CMS, appears a single time.
 */
export function projectsIn<T extends { documentId: string; categoryIds: readonly string[] }>(
	projects: readonly T[],
	categoryIds: ReadonlySet<string>,
): T[] {
	const seen = new Set<string>();
	return projects.filter((project) => {
		if (seen.has(project.documentId)) return false;
		if (!project.categoryIds.some((id) => categoryIds.has(id))) return false;
		seen.add(project.documentId);
		return true;
	});
}

/** Fields the listing sorts by. */
export interface Sortable {
	slug: string;
	title: string;
	sortIndex: number | null;
}

/**
 * Sorts a listing. Default: `sortIndex` ascending, items without one last, ties by title.
 * `name-asc`/`name-desc`: localized titles with the route locale's collation (Czech "ch" after
 * "h", case- and accent-insensitive, "M3" before "M10"). The slug breaks remaining ties so the
 * order is stable across requests.
 */
export function sortListing<T extends Sortable>(
	items: readonly T[],
	sort: Sort | undefined,
	locale: string,
): T[] {
	const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
	const byTitle = (a: T, b: T) => collator.compare(a.title, b.title) || compareSlugs(a, b);
	if (sort === "name-asc") return items.toSorted(byTitle);
	if (sort === "name-desc") return items.toSorted((a, b) => byTitle(b, a));
	return items.toSorted(
		(a, b) =>
			(a.sortIndex ?? Number.POSITIVE_INFINITY) - (b.sortIndex ?? Number.POSITIVE_INFINITY) ||
			byTitle(a, b),
	);
}

const compareSlugs = (a: Sortable, b: Sortable) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);

export interface Page<T> {
	items: T[];
	page: number;
	pageCount: number;
	total: number;
}

/**
 * One page of a listing. `pageCount` is at least 1, so an empty listing still has page 1.
 * Returns `null` for a page past the end.
 */
export function paginate<T>(items: readonly T[], page = 1, pageSize = PAGE_SIZE): Page<T> | null {
	const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
	if (page < 1 || page > pageCount) return null;
	return {
		items: items.slice((page - 1) * pageSize, page * pageSize),
		page,
		pageCount,
		total: items.length,
	};
}

/**
 * Page numbers to show in the pagination: always the first and last page and the pages next to
 * the current one; `null` marks a gap. A gap of one page shows that page instead.
 */
export function pageWindow(page: number, pageCount: number, radius = 1): (number | null)[] {
	const shown = new Set([1, pageCount]);
	for (let n = page - radius; n <= page + radius; n++) if (n >= 1 && n <= pageCount) shown.add(n);
	const sorted = [...shown].toSorted((a, b) => a - b);
	const result: (number | null)[] = [];
	for (const [index, n] of sorted.entries()) {
		const previous = sorted[index - 1];
		if (previous !== undefined && n - previous === 2) result.push(n - 1);
		else if (previous !== undefined && n - previous > 2) result.push(null);
		result.push(n);
	}
	return result;
}

/** What related-item ranking needs from a project. */
export interface Relatable {
	documentId: string;
	categoryIds: readonly string[];
	primaryCategoryId: string | null;
}

/**
 * Items related to `target`, at most `limit`: first those with the same primary category, then
 * those sharing any category with it. Within each group the input order is kept, so pass the
 * listing in default order. The target itself is never included.
 */
export function relatedTo<T extends Relatable>(
	items: readonly T[],
	target: Relatable,
	limit = 4,
): T[] {
	const categories = new Set(target.categoryIds);
	if (target.primaryCategoryId) categories.add(target.primaryCategoryId);
	const score = (item: T) => {
		if (item.documentId === target.documentId) return 0;
		if (target.primaryCategoryId && item.primaryCategoryId === target.primaryCategoryId) return 2;
		const itemCategories = item.primaryCategoryId
			? [...item.categoryIds, item.primaryCategoryId]
			: item.categoryIds;
		return itemCategories.some((id) => categories.has(id)) ? 1 : 0;
	};
	return items
		.map((item) => ({ item, score: score(item) }))
		.filter(({ score }) => score > 0)
		.toSorted((a, b) => b.score - a.score)
		.slice(0, limit)
		.map(({ item }) => item);
}

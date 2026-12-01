import { useMatches } from "@tanstack/react-router";

/**
 * Loader data a route can return to tell the header which category branch the page belongs to:
 * category slugs from the top level down (a category page's ancestors and itself, a design's
 * primary category trail).
 */
export interface ActiveCategories {
	activeCategories: string[];
}

function activeCategories(loaderData: unknown): string[] | undefined {
	if (typeof loaderData === "object" && loaderData !== null && "activeCategories" in loaderData) {
		return (loaderData as ActiveCategories).activeCategories;
	}
	return undefined;
}

const none: string[] = [];

/** The current page's category trail from the deepest route that reports one. */
export function useActiveCategories(): string[] {
	return (
		useMatches({
			select: (matches) =>
				matches.map((match) => activeCategories(match.loaderData)).findLast(Boolean),
		}) ?? none
	);
}

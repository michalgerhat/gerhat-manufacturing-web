import type { SharedStoreLink } from "@gerhat/cms-types";
import { isHttpUrl } from "./paths";

export interface StoreLink {
	platform: SharedStoreLink["platform"];
	url: string;
	/** The owner's own button text; without it the page names the platform. */
	label: string | null;
}

/**
 * Store links from the CMS, trimmed, without the ones that aren't http(s); blank labels become
 * `null`.
 */
export function storeLinks(
	links: readonly Pick<SharedStoreLink, "platform" | "url" | "label">[] | undefined,
): StoreLink[] {
	return (links ?? []).flatMap(({ platform, url, label }) => {
		const href = url.trim();
		return isHttpUrl(href) ? [{ platform, url: href, label: label?.trim() || null }] : [];
	});
}

import type { AnalyticsConfig } from "#/lib/analytics";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let warned = false;

/**
 * Umami settings for the page, from `UMAMI_WEBSITE_ID` (the site's ID in Umami) and the hostname
 * of `SITE_URL`. Without an ID, or with one that isn't a UUID (logged once), the site loads no
 * tracker: local development and the tests send nothing.
 */
export function analyticsConfig(): AnalyticsConfig | null {
	const websiteId = process.env.UMAMI_WEBSITE_ID?.trim();
	if (!websiteId) return null;
	if (!UUID.test(websiteId)) {
		if (!warned) {
			warned = true;
			console.warn(`UMAMI_WEBSITE_ID "${websiteId}" is not a UUID; analytics is off.`);
		}
		return null;
	}
	return { websiteId: websiteId.toLowerCase(), domain: siteHostname() };
}

function siteHostname(): string | null {
	try {
		return new URL(process.env.SITE_URL?.trim() ?? "").hostname || null;
	} catch {
		return null;
	}
}

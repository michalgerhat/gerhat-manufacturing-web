import { timingSafeEqual } from "node:crypto";
import { clearCache } from "./cache.server";

/**
 * What the CMS calls after content changes (`POST /api/revalidate`, see `apps/cms/src/revalidate.ts`):
 * every in-memory CMS cache is dropped, which also rebuilds the search index on its next use, and
 * Cloudflare's cache is purged so visitors see the change within seconds instead of after
 * `s-maxage`. The CMS sends one call per changed entry, so publishing both locales of a design
 * is two calls; the purge waits for a short quiet period and then runs once.
 */

/** How long the purge waits for more changes before it runs. */
export const PURGE_DELAY_MS = 2_000;

/** The shared secret the CMS sends as `Authorization: Bearer …`. Unset means the endpoint is off. */
function revalidateSecret(): string | null {
	return process.env.REVALIDATE_SECRET?.trim() || null;
}

/** Whether the request carries the shared secret. Constant-time, so the secret can't be guessed byte by byte. */
export function isAuthorized(authorization: string | null): boolean {
	const secret = revalidateSecret();
	if (!secret || !authorization?.startsWith("Bearer ")) return false;
	const given = Buffer.from(authorization.slice("Bearer ".length));
	const expected = Buffer.from(secret);
	return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Purges everything in the Cloudflare zone. A change can show on many pages (a design is on its
 * categories, the home lanes, search and the sitemap), and the site is small, so a full purge is
 * simpler and safer than working out URLs. Off when `CLOUDFLARE_ZONE_ID` or
 * `CLOUDFLARE_API_TOKEN` (permission: Zone → Cache Purge) is missing, e.g. in development.
 */
export async function purgeCloudflare(fetchImpl: typeof fetch = fetch): Promise<boolean> {
	const zone = process.env.CLOUDFLARE_ZONE_ID?.trim();
	const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
	if (!zone || !token) return false;
	const response = await fetchImpl(
		`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zone)}/purge_cache`,
		{
			method: "POST",
			headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
			body: JSON.stringify({ purge_everything: true }),
			signal: AbortSignal.timeout(10_000),
		},
	);
	if (!response.ok) {
		throw new Error(`Cloudflare purge responded ${response.status}: ${await response.text()}`);
	}
	return true;
}

let pending: ReturnType<typeof setTimeout> | undefined;

/**
 * Drops the in-memory caches now (so the next request reads fresh content from the CMS) and
 * schedules one Cloudflare purge after `PURGE_DELAY_MS` without further calls. Clearing again
 * right before the purge catches a request that refilled a cache while Strapi was still saving
 * the other locale.
 */
export function revalidate(purge: () => Promise<boolean> = purgeCloudflare): void {
	clearCache();
	clearTimeout(pending);
	pending = setTimeout(() => {
		pending = undefined;
		clearCache();
		purge().then(
			(purged) => {
				if (purged) console.info("Revalidate: Cloudflare cache purged");
			},
			(error) => console.error("Revalidate: Cloudflare purge failed", error),
		);
	}, PURGE_DELAY_MS);
}

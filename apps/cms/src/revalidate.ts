import type { Core } from "@strapi/strapi";

/**
 * Tells the website that published content changed, so it drops its caches, rebuilds search and
 * purges Cloudflare (`apps/web/src/server/revalidate.server.ts`). Defined in code instead of an
 * admin-UI webhook, so every environment gets it from its `.env` and it can't be edited away.
 *
 * Off unless `WEB_REVALIDATE_URL` and `REVALIDATE_SECRET` are set (e.g. in development).
 */

/** Events that change what the site shows. Saving a draft doesn't, so `entry.update` is left out. */
export const REVALIDATE_EVENTS = new Set([
	"entry.publish",
	"entry.unpublish",
	"entry.delete",
	"media.update",
	"media.delete",
]);

interface EventPayload {
	uid?: string;
}

/** Whether an event changes the site: site content types (`api::…`) and media. */
export function affectsSite(event: string, payload: EventPayload | undefined): boolean {
	if (!REVALIDATE_EVENTS.has(event)) return false;
	return event.startsWith("media.") || (payload?.uid?.startsWith("api::") ?? false);
}

export function registerRevalidate(strapi: Core.Strapi, fetchImpl: typeof fetch = fetch): void {
	const url = process.env.WEB_REVALIDATE_URL?.trim();
	const secret = process.env.REVALIDATE_SECRET?.trim();
	if (!url || !secret) {
		strapi.log.info("[revalidate] WEB_REVALIDATE_URL or REVALIDATE_SECRET not set; off");
		return;
	}

	strapi.eventHub.subscribe(async (event: string, payload?: EventPayload) => {
		if (!affectsSite(event, payload)) return;
		// Not awaited: the event hub waits for its subscribers, and the editor shouldn't.
		fetchImpl(url, {
			method: "POST",
			headers: { Authorization: `Bearer ${secret}` },
			signal: AbortSignal.timeout(10_000),
		}).then(
			(response) => {
				if (!response.ok)
					strapi.log.warn(`[revalidate] ${event}: web responded ${response.status}`);
			},
			(error: unknown) => strapi.log.warn(`[revalidate] ${event}: ${String(error)}`),
		);
	});
}

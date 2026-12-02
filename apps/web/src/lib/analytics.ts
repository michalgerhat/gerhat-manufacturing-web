/**
 * Umami, the site's cookieless analytics (`stats.<domain>`). The tracker is served first-party
 * from `/_s/` (Caddy proxies it to Umami, `infra/caddy/Caddyfile`), so fewer ad blockers drop it.
 * It counts page views itself, client-side navigation included (it hooks `history.pushState`).
 */

/** Where Caddy serves Umami: `/_s/script.js` is the tracker, `/_s/api/send` its endpoint. */
export const ANALYTICS_PATH = "/_s";

/** What the page needs to load the tracker. */
export interface AnalyticsConfig {
	/** The site's ID in Umami (Settings → Websites). */
	websiteId: string;
	/**
	 * Only this hostname sends data, so local and test copies of the site don't count: `SITE_URL`'s
	 * hostname. `null` (no valid `SITE_URL`) sets no limit, and any hostname sends.
	 */
	domain: string | null;
}

/**
 * Runs before the tracker (`window.umamiConfig`, Umami ≥ 3.1). Its `beforeSend` drops the search
 * text from what is sent: the `q` parameter from the page and referrer URLs, and the title of the
 * results page and of the page right after it. The results page's title quotes the query, and
 * right after a client-side move away from it the title may not have changed yet when Umami
 * reads it. Everything else in the URL
 * stays, so UTM parameters and `?sort=`/`?page=` still reach Umami. It is inlined into the page
 * as written, so it has no imports. Umami sends same-site referrers without the origin
 * (`/en/search?q=…`); those stay relative.
 */
export const UMAMI_CONFIG_SCRIPT = `window.umamiConfig = {
	beforeSend: function (type, payload) {
		function withoutQuery(url) {
			if (typeof url !== "string" || !url) return { url: url, had: false };
			try {
				var parsed = new URL(url, location.href);
				if (!parsed.searchParams.has("q")) return { url: url, had: false };
				parsed.searchParams.delete("q");
				var rest = parsed.pathname + parsed.search + parsed.hash;
				return { url: url.charAt(0) === "/" ? rest : parsed.origin + rest, had: true };
			} catch (error) {
				return { url: url, had: false };
			}
		}
		if (!payload) return payload;
		var page = withoutQuery(payload.url);
		var from = withoutQuery(payload.referrer);
		payload.url = page.url;
		payload.referrer = from.url;
		// Umami sends a same-site referrer as a path: coming from this site's own results page.
		var fromResults = from.had && from.url.charAt(0) === "/";
		if (page.had || fromResults) delete payload.title;
		return payload;
	},
};`;

export const TRACKER_SRC = `${ANALYTICS_PATH}/script.js`;

/**
 * The tracker's script tag (after `UMAMI_CONFIG_SCRIPT`). The root document renders both itself:
 * a route's `head().scripts` are dropped from the DOM after hydration and may be injected again
 * on a later navigation, which would start a second tracker counting every page twice.
 */
export function trackerAttributes(config: AnalyticsConfig) {
	return {
		src: TRACKER_SRC,
		defer: true,
		"data-website-id": config.websiteId,
		"data-host-url": ANALYTICS_PATH,
		...(config.domain && { "data-domains": config.domain }),
	};
}

type EventData = Record<string, string | number | boolean>;

declare global {
	interface Window {
		umami?: { track: (name: string, data?: EventData) => Promise<void> };
	}
}

/**
 * Sends a custom event to Umami. The app can start before the deferred tracker has run (its
 * bundle is an async module); then the event waits for the tracker to load. Without a tracker
 * (not configured or blocked) it does nothing. The request is `keepalive`, so it still goes out
 * when the event is a click on a link that leaves the site.
 */
export function trackEvent(name: string, data: EventData): void {
	if (typeof window === "undefined") return;
	const send = () => window.umami?.track(name, data).catch(() => {});
	if (window.umami) {
		send();
		return;
	}
	document
		.querySelector(`script[src="${TRACKER_SRC}"]`)
		?.addEventListener("load", send, { once: true });
}

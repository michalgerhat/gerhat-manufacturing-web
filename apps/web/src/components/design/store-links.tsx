import { Button } from "#/components/ui/button";
import { ExternalLinkIcon } from "#/icons";
import { trackEvent } from "#/lib/analytics";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import type { StoreLink } from "#/lib/store-links";
import { m } from "#/paraglide/messages";

export interface StoreLinksProps {
	locale: Locale;
	links: StoreLink[];
	/** The design's slug, sent with the `store_click` event; absent on pages that aren't a design. */
	design?: string;
	className?: string;
}

const platformNames: Record<StoreLink["platform"], (locale: Locale) => string> = {
	"own-store": (locale) => m.store_own_store({}, { locale }),
	printables: (locale) => m.store_printables({}, { locale }),
	makerworld: (locale) => m.store_makerworld({}, { locale }),
	thangs: (locale) => m.store_thangs({}, { locale }),
	cults3d: (locale) => m.store_cults3d({}, { locale }),
	etsy: (locale) => m.store_etsy({}, { locale }),
	other: (locale) => m.store_other({}, { locale }),
};

/**
 * Where to get the design: the first store is the primary button, the rest secondary. A click
 * (or Enter) on one is counted in Umami as `store_click`, with the design, the platform and the
 * page's locale.
 */
export function StoreLinks({ locale, links, design, className }: StoreLinksProps) {
	const trackStoreClick = (link: StoreLink) =>
		trackEvent("store_click", { ...(design && { design }), platform: link.platform, locale });
	return (
		<ul className={cn("flex flex-wrap gap-3", className)}>
			{links.map((link, index) => (
				<li key={`${link.platform}:${link.url}`}>
					<Button asChild variant={index === 0 ? "primary" : "secondary"}>
						<a
							href={link.url}
							data-platform={link.platform}
							onClick={() => trackStoreClick(link)}
							// A middle click opens a tab without a `click` event.
							onAuxClick={(event) => event.button === 1 && trackStoreClick(link)}
						>
							{link.label ?? platformNames[link.platform](locale)}
							<ExternalLinkIcon size={18} />
						</a>
					</Button>
				</li>
			))}
		</ul>
	);
}

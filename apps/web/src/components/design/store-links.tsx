import { Button } from "#/components/ui/button";
import { ExternalLinkIcon } from "#/icons";
import { trackEvent } from "#/lib/analytics";
import { cn } from "#/lib/cn";
import type { Locale } from "#/lib/i18n";
import { COMING_SOON, formatPrice, type StoreLink } from "#/lib/store-links";
import { m } from "#/paraglide/messages";

export interface StoreLinksProps {
	locale: Locale;
	links: StoreLink[];
	/** The design's slug, sent with the `store_click` event; absent on pages that aren't a design. */
	design?: string;
	className?: string;
}

type StorePlatform = Exclude<StoreLink["platform"], typeof COMING_SOON>;

const platformNames: Record<StorePlatform, (locale: Locale) => string> = {
	"own-store": (locale) => m.store_own_store({}, { locale }),
	printables: (locale) => m.store_printables({}, { locale }),
	makerworld: (locale) => m.store_makerworld({}, { locale }),
	thangs: (locale) => m.store_thangs({}, { locale }),
	cults3d: (locale) => m.store_cults3d({}, { locale }),
	thingiverse: (locale) => m.store_thingiverse({}, { locale }),
	etsy: (locale) => m.store_etsy({}, { locale }),
	other: (locale) => m.store_other({}, { locale }),
};

/**
 * "Free – Printables", "10 Kč – Náš e-shop": the price (or Free), then the store. Just "Coming soon"
 * where the design isn't out yet.
 */
export function buttonText(link: StoreLink, locale: Locale): string {
	if (link.platform === COMING_SOON) return m.store_coming_soon({}, { locale });
	return m.store_button(
		{
			price: link.price ? formatPrice(link.price, locale) : m.store_free({}, { locale }),
			store: platformNames[link.platform](locale),
		},
		{ locale },
	);
}

/** The own store is the site's accent button, any other store an outlined one; platforms have their own colours. */
const buttonProps = (platform: StorePlatform) =>
	platform === "own-store"
		? ({ variant: "primary" } as const)
		: platform === "other"
			? ({ variant: "secondary" } as const)
			: ({ variant: "custom", className: "store-button" } as const);

/**
 * Where to get the design: one button per store, each platform in its own colour. A click (or
 * Enter) on one is counted in Umami as `store_click`, with the design, the platform and the page's
 * locale. "Coming soon" is a disabled grey button.
 */
export function StoreLinks({ locale, links, design, className }: StoreLinksProps) {
	const trackStoreClick = (link: StoreLink) =>
		trackEvent("store_click", {
			...(design && { design }),
			platform: link.platform,
			locale,
		});
	return (
		<ul className={cn("flex flex-wrap gap-3", className)}>
			{links.map((link, index) => (
				// Two links can be the same (e.g. two "coming soon"), so the position is part of the identity.
				// biome-ignore lint/suspicious/noArrayIndexKey: list is static
				<li key={`${index}:${link.platform}:${link.url}`}>
					{link.platform === COMING_SOON ? (
						<Button
							variant="secondary"
							disabled
							className="bg-surface-muted text-ink-muted disabled:opacity-100"
						>
							{buttonText(link, locale)}
						</Button>
					) : (
						<Button asChild {...buttonProps(link.platform)}>
							<a
								href={link.url}
								target="_blank"
								rel="noopener noreferrer"
								data-platform={link.platform}
								onClick={() => trackStoreClick(link)}
								// A middle click opens a tab without a `click` event.
								onAuxClick={(event) => event.button === 1 && trackStoreClick(link)}
							>
								{buttonText(link, locale)}
								<ExternalLinkIcon size={18} />
							</a>
						</Button>
					)}
				</li>
			))}
		</ul>
	);
}

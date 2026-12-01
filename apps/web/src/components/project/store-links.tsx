import { Button } from "#/components/ui/button";
import { ExternalLinkIcon } from "#/icons";
import type { Locale } from "#/lib/i18n";
import { m } from "#/paraglide/messages";
import type { StoreLink } from "#/server/project";

export interface StoreLinksProps {
	locale: Locale;
	links: StoreLink[];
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

/** Where to get the design: the first store is the primary button, the rest secondary. */
export function StoreLinks({ locale, links }: StoreLinksProps) {
	return (
		<ul className="flex flex-wrap gap-3">
			{links.map((link, index) => (
				<li key={`${link.platform}:${link.url}`}>
					<Button asChild variant={index === 0 ? "primary" : "secondary"}>
						<a href={link.url} data-platform={link.platform}>
							{link.label ?? platformNames[link.platform](locale)}
							<ExternalLinkIcon size={18} />
						</a>
					</Button>
				</li>
			))}
		</ul>
	);
}

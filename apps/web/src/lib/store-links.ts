import type { SharedStoreLink } from "@gerhat/cms-types";
import type { Locale } from "./i18n";
import { isHttpUrl } from "./paths";

export const CURRENCIES = ["CZK", "EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

type Platform = SharedStoreLink["platform"];

/** "Coming soon" is a platform of its own: a disabled button without a store, link or price. */
export const COMING_SOON = "coming-soon" satisfies Platform;

export type StoreLink =
	| {
			platform: Exclude<Platform, typeof COMING_SOON>;
			url: string;
			/** What the design costs there; `null` when it's free. */
			price: { amount: number; currency: Currency } | null;
	  }
	| { platform: typeof COMING_SOON; url: null; price: null };

/** A store link as Strapi returns it. */
export type CmsStoreLink = Pick<SharedStoreLink, "platform" | "url" | "price" | "currency">;

/**
 * Store links from the CMS, trimmed, without the ones that aren't http(s). A "coming soon" one is
 * kept without its URL and price, whatever they are. A link without a price (or a price of 0) is
 * free; a price without a currency is in CZK, the CMS's default.
 */
export function storeLinks(links: readonly CmsStoreLink[] | undefined): StoreLink[] {
	return (links ?? []).flatMap(({ platform, url, price, currency }): StoreLink[] => {
		if (platform === COMING_SOON) return [{ platform, url: null, price: null }];
		const href = url?.trim() ?? "";
		if (!isHttpUrl(href)) return [];
		// Strapi may send a decimal as a string.
		const amount = price === null || price === undefined ? Number.NaN : Number(price);
		return [
			{
				platform,
				url: href,
				price:
					amount > 0
						? { amount, currency: CURRENCIES.find((code) => code === currency) ?? "CZK" }
						: null,
			},
		];
	});
}

/**
 * A price as the locale writes it: Czech with its own symbols ("10 Kč", "4,99 €", "5 US$"),
 * English with the currency's code after the number ("10 CZK", "4.99 EUR"). Whole amounts
 * without decimals.
 */
export function formatPrice(
	{ amount, currency }: { amount: number; currency: Currency },
	locale: Locale,
) {
	const digits = Number.isInteger(amount) ? 0 : 2;
	if (locale === "cs") {
		return new Intl.NumberFormat("cs-CZ", {
			style: "currency",
			currency,
			minimumFractionDigits: digits,
			maximumFractionDigits: digits,
		}).format(amount);
	}
	const number = new Intl.NumberFormat("en", {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits,
	}).format(amount);
	return `${number} ${currency}`;
}

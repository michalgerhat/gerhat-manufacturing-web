import type { Core } from "@strapi/strapi";
import { backfillLocales, registerLocaleSync } from "./locale-sync";
import { DEFAULT_LOCALE, LOCALES } from "./locales";
import { registerRevalidate } from "./revalidate";

type LocaleService = {
	findByCode(code: string): Promise<unknown>;
	create(locale: { code: string; name: string }): Promise<unknown>;
	getDefaultLocale(): Promise<string>;
	setDefaultLocale(params: { code: string }): Promise<unknown>;
};

export default {
	register({ strapi }: { strapi: Core.Strapi }) {
		registerLocaleSync(strapi);
		registerRevalidate(strapi);
	},

	/**
	 * Makes sure both site locales exist, English is the default, and every document exists in
	 * every locale (see `backfillLocales`). Safe to run on every start.
	 */
	async bootstrap({ strapi }: { strapi: Core.Strapi }) {
		const locales = strapi.plugin("i18n").service("locales") as LocaleService;

		for (const locale of LOCALES) {
			if (!(await locales.findByCode(locale.code))) {
				await locales.create(locale);
				strapi.log.info(`[bootstrap] created locale ${locale.code}`);
			}
		}

		if ((await locales.getDefaultLocale()) !== DEFAULT_LOCALE) {
			await locales.setDefaultLocale({ code: DEFAULT_LOCALE });
		}

		await backfillLocales(strapi);
	},
};

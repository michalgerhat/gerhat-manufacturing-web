import type { Core } from "@strapi/strapi";
import { registerLocaleSync } from "./locale-sync";
import { registerRevalidate } from "./revalidate";

/** Locales the site is published in. The first one is the default. */
const LOCALES = [
	{ code: "en", name: "English (en)" },
	{ code: "cs", name: "Czech (cs)" },
] as const;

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

	/** Makes sure both site locales exist and English is the default. Safe to run on every start. */
	async bootstrap({ strapi }: { strapi: Core.Strapi }) {
		const locales = strapi.plugin("i18n").service("locales") as LocaleService;

		for (const locale of LOCALES) {
			if (!(await locales.findByCode(locale.code))) {
				await locales.create(locale);
				strapi.log.info(`[bootstrap] created locale ${locale.code}`);
			}
		}

		const defaultCode = LOCALES[0].code;
		if ((await locales.getDefaultLocale()) !== defaultCode) {
			await locales.setDefaultLocale({ code: defaultCode });
		}
	},
};

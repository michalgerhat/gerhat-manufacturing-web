/** Locales the site is published in. The first one is the default (see CLAUDE.md, "CMS rules"). */
export const LOCALES = [
	{ code: "en", name: "English (en)" },
	{ code: "cs", name: "Czech (cs)" },
] as const;

export const DEFAULT_LOCALE = LOCALES[0].code;

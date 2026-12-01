import preview from "../../../.storybook/preview";
import { LanguageSwitch } from "./language-switch";

const meta = preview.meta({
	title: "Layout/LanguageSwitch",
	component: LanguageSwitch,
	args: { locale: "en", hrefs: { en: "/en/page", cs: "/cs/page" } },
});

export const FromEnglish = meta.story({});

export const FromCzech = meta.story({ args: { locale: "cs" } });

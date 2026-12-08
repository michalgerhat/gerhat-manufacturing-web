import { layoutFixture } from "#/mocks/layout";
import preview from "../../../.storybook/preview";
import { SiteFooter } from "./site-footer";

const { languageHrefs: _l, currentPath: _p, ...en } = layoutFixture("en");
const { languageHrefs: _lc, currentPath: _pc, ...cs } = layoutFixture("cs");

const meta = preview.meta({
	title: "Layout/SiteFooter",
	component: SiteFooter,
	parameters: { layout: "fullscreen" },
	args: { ...en, hasAbout: true, year: 2026 },
});

export const English = meta.story({});

export const Czech = meta.story({ args: cs });

/** Global's footer-categories switch off: Contact and Follow move to the right on wide screens. */
export const WithoutCategories = meta.story({ args: { menu: [] } });

export const Minimal = meta.story({
	args: {
		tagline: null,
		contactEmail: null,
		contactAddress: null,
		socials: [],
		menu: [],
		hasAbout: false,
	},
});

export const Mobile = meta.story({
	globals: { viewport: { value: "mobile1", isRotated: false } },
});

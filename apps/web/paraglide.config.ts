import { paraglideVitePlugin } from "@inlang/paraglide-js";

/**
 * Compiles `messages/*.json` into typed message functions in `src/paraglide` (git-ignored).
 * The locale always comes from the route and is passed to each message explicitly
 * (`m.key(inputs, { locale })`), so the runtime never guesses it from global or request state.
 */
export const paraglide = () =>
	paraglideVitePlugin({
		project: "./project.inlang",
		outdir: "./src/paraglide",
		strategy: ["baseLocale"],
		emitTsDeclarations: true,
		emitPrettierIgnore: false,
		emitReadme: false,
		isServer: "import.meta.env.SSR",
	});

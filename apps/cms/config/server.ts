import type { Core } from "@strapi/strapi";
import { requireEnv } from "../src/utils/require-env";

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => {
	// The public URL (https://cms.gerhat.cz in production). Unset in development.
	const url = env("PUBLIC_URL", "");
	return {
		host: env("HOST", "0.0.0.0"),
		port: env.int("PORT", 1338),
		...(url ? { url } : {}),
		// Behind Caddy in production: trust X-Forwarded-Proto/For, so admin cookies are `Secure`.
		proxy: { koa: env.bool("IS_PROXIED", false) },
		app: {
			keys: requireEnv("APP_KEYS", env.array("APP_KEYS")),
		},
		webhooks: {
			populateRelations: env.bool("WEBHOOKS_POPULATE_RELATIONS", false),
		},
	};
};

export default config;

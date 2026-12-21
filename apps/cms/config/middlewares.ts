import type { Core } from "@strapi/strapi";
import { MAX_UPLOAD_BYTES } from "../src/utils/upload-limit";

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => {
	// Media on R2 is served from its own domain; the admin must be allowed to show it.
	const mediaOrigin = env("R2_PUBLIC_URL", "");
	const mediaSources = ["'self'", "data:", "blob:", ...(mediaOrigin ? [mediaOrigin] : [])];
	return [
		"strapi::logger",
		"strapi::errors",
		{
			name: "strapi::security",
			config: {
				contentSecurityPolicy: {
					useDefaults: true,
					directives: {
						"connect-src": ["'self'", "https:"],
						"img-src": [...mediaSources, "market-assets.strapi.io"],
						"media-src": mediaSources,
						upgradeInsecureRequests: null,
					},
				},
			},
		},
		"strapi::cors",
		"strapi::poweredBy",
		"strapi::query",
		{
			name: "strapi::body",
			config: { formidable: { maxFileSize: MAX_UPLOAD_BYTES } },
		},
		// After the body is parsed: refuses SVG uploads that could run code (src/utils/svg-safety.ts).
		"global::svg-guard",
		"strapi::session",
		"strapi::favicon",
		"strapi::public",
	];
};

export default config;

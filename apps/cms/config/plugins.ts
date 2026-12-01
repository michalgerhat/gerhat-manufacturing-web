import type { Core } from "@strapi/strapi";

// Uploads: images, video and PDF (e.g. print instructions). SVG is denied because it can carry scripts.
const allowedTypes = ["image/*", "video/*", "application/pdf"];
const deniedTypes = ["image/svg+xml"];

const config = (_: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
	upload: {
		config: {
			sizeLimit: 250 * 1024 * 1024, // 250 MB for short product videos; keep in sync with middlewares.ts
			security: { allowedTypes, deniedTypes },
		},
	},
});

export default config;

import type { Core } from "@strapi/strapi";

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024; // keep in sync with upload.sizeLimit in plugins.ts

const config: Core.Config.Middlewares = [
	"strapi::logger",
	"strapi::errors",
	"strapi::security",
	"strapi::cors",
	"strapi::poweredBy",
	"strapi::query",
	{
		name: "strapi::body",
		config: { formidable: { maxFileSize: MAX_UPLOAD_BYTES } },
	},
	"strapi::session",
	"strapi::favicon",
	"strapi::public",
];

export default config;

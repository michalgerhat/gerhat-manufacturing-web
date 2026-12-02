import type { Core } from "@strapi/strapi";
import { requireEnv } from "../src/utils/require-env";

// Uploads: images, video and PDF (e.g. print instructions). SVG is denied because it can carry scripts.
const allowedTypes = ["image/*", "video/*", "application/pdf"];
const deniedTypes = ["image/svg+xml"];

/**
 * Cloudflare R2 (S3-compatible) when `R2_BUCKET` is set, local disk (`public/uploads`) otherwise.
 * Files are served from the bucket's public custom domain (`R2_PUBLIC_URL`, e.g.
 * https://media.gerhat.cz), so media never goes through the VPS. R2 has no ACLs, so none is sent.
 */
function r2Provider(env: Core.Config.Shared.ConfigParams["env"]) {
	const bucket = env("R2_BUCKET", "");
	if (!bucket) return {};
	return {
		provider: "aws-s3",
		providerOptions: {
			baseUrl: requireEnv("R2_PUBLIC_URL", env("R2_PUBLIC_URL", "")),
			s3Options: {
				endpoint: `https://${requireEnv("R2_ACCOUNT_ID", env("R2_ACCOUNT_ID", ""))}.r2.cloudflarestorage.com`,
				region: "auto",
				credentials: {
					accessKeyId: requireEnv("R2_ACCESS_KEY_ID", env("R2_ACCESS_KEY_ID", "")),
					secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY", env("R2_SECRET_ACCESS_KEY", "")),
				},
				params: { Bucket: bucket, ACL: undefined },
			},
		},
		actionOptions: { upload: {}, uploadStream: {}, delete: {} },
	};
}

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
	upload: {
		config: {
			...r2Provider(env),
			sizeLimit: 250 * 1024 * 1024, // 250 MB for short product videos; keep in sync with middlewares.ts
			security: { allowedTypes, deniedTypes },
		},
	},
});

export default config;

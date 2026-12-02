import type { Core } from "@strapi/strapi";
import { requireEnv } from "../src/utils/require-env";
import { MAX_UPLOAD_BYTES } from "../src/utils/upload-limit";

/**
 * Uploads: the formats every browser shows (src/admin/media-hints.ts tells editors), plus PDF
 * (e.g. print instructions). HEIC or QuickTime would upload fine and then not play on the site.
 * SVG is left out because it can carry scripts.
 */
export const UPLOAD_MIME_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/avif",
	"image/gif",
	"video/mp4",
	"video/webm",
	"application/pdf",
];
const allowedTypes = UPLOAD_MIME_TYPES;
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
			sizeLimit: MAX_UPLOAD_BYTES,
			security: { allowedTypes, deniedTypes },
		},
	},
});

export default config;

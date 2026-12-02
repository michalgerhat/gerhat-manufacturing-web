/**
 * Largest file the media library accepts: 95 MiB (≈ 99.6 MB). Uploads reach Strapi through
 * Cloudflare, whose free plan refuses request bodies over 100 MB, and the multipart request is a
 * little larger than the file, so the limit stays just below that. Used by the upload plugin and
 * the body parser; Caddy's `request_body` in infra/caddy/Caddyfile allows a bit more.
 */
export const MAX_UPLOAD_BYTES = 95 * 1024 * 1024;

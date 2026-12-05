import type { CollectionResponse, SingleResponse } from "@gerhat/cms-types";
import { type StrapiQuery, toStrapiSearchParams } from "#/lib/strapi-query";

/**
 * Server-only Strapi REST client. Uses the read-only API token from the environment, so it must
 * never be imported from code that runs in the browser (the `.server.ts` suffix enforces that).
 */

export class CmsError extends Error {
	constructor(
		message: string,
		readonly status?: number,
	) {
		super(message);
		this.name = "CmsError";
	}
}

function cmsConfig() {
	const url = process.env.STRAPI_URL;
	const token = process.env.STRAPI_API_TOKEN;
	if (!url || !token) {
		throw new CmsError("STRAPI_URL and STRAPI_API_TOKEN must be set (see apps/web/.env.example)");
	}
	return { url: url.replace(/\/+$/, ""), token };
}

/**
 * The fields every media populate asks for. `updatedAt` versions the URLs (`mediaUrl`): media is
 * cached for a year, so a query without it would keep showing a replaced file. Use this list
 * rather than writing one.
 */
export const MEDIA_FIELDS = [
	"url",
	"mime",
	"width",
	"height",
	"alternativeText",
	"formats",
	"updatedAt",
];

/**
 * Turns a relative media URL (local upload provider) into an absolute one that visitors can load:
 * against `STRAPI_PUBLIC_URL` when the server reaches the CMS on an internal address (production),
 * else against `STRAPI_URL`. Uploads on R2 already have absolute URLs and are kept as they are.
 */
export function cmsMediaUrl(url: string): string {
	const base = process.env.STRAPI_PUBLIC_URL?.trim().replace(/\/+$/, "") || cmsConfig().url;
	return new URL(url, `${base}/`).href;
}

async function request<T>(path: string, query: StrapiQuery): Promise<T | null> {
	const { url, token } = cmsConfig();
	const search = toStrapiSearchParams(query).toString();
	const response = await fetch(`${url}/api${path}${search ? `?${search}` : ""}`, {
		headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
		signal: AbortSignal.timeout(10_000),
	});
	if (response.status === 404) return null;
	if (!response.ok) {
		throw new CmsError(`Strapi ${path} responded ${response.status}`, response.status);
	}
	return (await response.json()) as T;
}

/**
 * A single type (`/global`) or one document (`/designs/{documentId}`), or `null` when it has no
 * published version in the requested locale.
 */
export async function cmsGetSingle<T>(path: string, query: StrapiQuery = {}): Promise<T | null> {
	const body = await request<SingleResponse<T>>(path, query);
	return body?.data ?? null;
}

/** Every document of a collection type, fetched page by page (Strapi caps a page at 100). */
export async function cmsGetAll<T>(path: string, query: StrapiQuery = {}): Promise<T[]> {
	const items: T[] = [];
	for (let page = 1; ; page++) {
		const body = await request<CollectionResponse<T>>(path, {
			...query,
			pagination: { page, pageSize: 100 },
		});
		if (!body) return items;
		items.push(...body.data);
		if (page >= body.meta.pagination.pageCount) return items;
	}
}

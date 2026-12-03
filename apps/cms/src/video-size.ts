import { open } from "node:fs/promises";
import path from "node:path";
import type { Core } from "@strapi/strapi";
import { type ByteReader, videoDimensions } from "./utils/video-dimensions";

const FILE_UID = "plugin::upload.file";

interface FileRow {
	id: number;
	url: string;
	mime: string;
	width: number | null;
	height: number | null;
}

/**
 * Strapi measures uploaded images only. This gives uploaded videos their width and height too,
 * read from the file's header, so the site reserves a video's real shape before it loads (no
 * jump from 16:9 to the real shape). Runs after an upload or a replaced file, and on startup for
 * videos uploaded before. A file it can't read gets no size: the site then reserves 16:9 and
 * takes the file's shape once its metadata loads.
 */
export function registerVideoSize(strapi: Core.Strapi) {
	strapi.db.lifecycles.subscribe({
		models: [FILE_UID],
		async afterCreate(event) {
			await measure(strapi, event.result as FileRow, false);
		},
		async afterUpdate(event) {
			// A replaced file comes with a new URL; editing its name or alt text doesn't.
			const data = (event.params as { data?: { url?: string } }).data;
			if (data?.url) await measure(strapi, event.result as FileRow, true);
		},
	});
}

/**
 * Measures the videos that have no size yet, in the background: startup doesn't wait for a slow
 * media host. A file that can't be read is tried again on the next start.
 */
export function backfillVideoSizes(strapi: Core.Strapi) {
	void (async () => {
		const rows = (await strapi.db.query(FILE_UID).findMany({
			select: ["id", "url", "mime", "width", "height"],
			where: { mime: { $startsWith: "video/" }, width: { $null: true } },
		})) as FileRow[];
		for (const row of rows) await measure(strapi, row, false);
	})().catch((error) => strapi.log.warn(`[video-size] backfill failed: ${String(error)}`));
}

/** `replaced`: a new file in place of another, whose size must not stay if this one has none. */
async function measure(strapi: Core.Strapi, file: FileRow, replaced: boolean) {
	if (!file?.mime?.startsWith("video/")) return;
	let dimensions: { width: number; height: number } | null = null;
	try {
		const source = await byteSource(strapi, file.url);
		if (source) {
			try {
				dimensions = await videoDimensions(file.mime, source.size, source.read);
			} finally {
				await source.close();
			}
		}
	} catch (error) {
		strapi.log.warn(`[video-size] ${file.url}: ${String(error)}`);
	}
	if (!dimensions) {
		strapi.log.warn(`[video-size] no size found in ${file.url}`);
		if (replaced && (file.width !== null || file.height !== null)) {
			await strapi.db
				.query(FILE_UID)
				.update({ where: { id: file.id }, data: { width: null, height: null } });
		}
		return;
	}
	await strapi.db.query(FILE_UID).update({ where: { id: file.id }, data: dimensions });
	strapi.log.info(`[video-size] ${file.url}: ${dimensions.width}×${dimensions.height}`);
}

interface ByteSource {
	size: number;
	read: ByteReader;
	close(): Promise<void>;
}

/** The file on local disk (`/uploads/…`), or in the bucket by its public URL (by range). */
async function byteSource(strapi: Core.Strapi, url: string): Promise<ByteSource | null> {
	if (/^https?:\/\//.test(url)) return remoteSource(url);
	if (!url.startsWith("/uploads/")) return null;
	const handle = await open(path.join(strapi.dirs.static.public, url));
	let size: number;
	try {
		({ size } = await handle.stat());
	} catch (error) {
		await handle.close();
		throw error;
	}
	return {
		size,
		read: async (start, length) => {
			const buffer = new Uint8Array(Math.max(0, Math.min(length, size - start)));
			await handle.read(buffer, 0, buffer.length, start);
			return buffer;
		},
		close: () => handle.close(),
	};
}

/** How long one request to the media host may take. */
const REQUEST_TIMEOUT_MS = 15_000;

async function remoteSource(url: string): Promise<ByteSource | null> {
	const range = async (start: number, length: number) => {
		const response = await fetch(url, {
			headers: { Range: `bytes=${start}-${start + length - 1}` },
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
		// A server that ignores ranges would send the whole file for every read.
		if (response.status !== 206) {
			await response.body?.cancel();
			throw new Error(`${response.status} for bytes ${start}+${length} (ranges needed)`);
		}
		return new Uint8Array(await response.arrayBuffer());
	};
	const head = await fetch(url, {
		method: "HEAD",
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});
	const size = Number(head.headers.get("content-length"));
	if (!head.ok || !size) return null;
	return { size, read: range, close: async () => {} };
}

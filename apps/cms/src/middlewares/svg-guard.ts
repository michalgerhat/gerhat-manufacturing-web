import { readFile } from "node:fs/promises";
import type { Core } from "@strapi/strapi";
import { svgProblem } from "../utils/svg-safety";

interface UploadedFile {
	filepath: string;
	mimetype?: string | null;
	originalFilename?: string | null;
}

const isSvg = (file: UploadedFile) =>
	file.mimetype === "image/svg+xml" || /\.svg$/i.test(file.originalFilename ?? "");

/**
 * Refuses an uploaded SVG that could run code or load other content (`svgProblem`), on every
 * upload route (media library, replacing a file, API). Runs after `strapi::body`, which has saved
 * the files to disk.
 */
export default (_config: unknown, _ctx: { strapi: Core.Strapi }) =>
	async (
		ctx: {
			request: { files?: Record<string, UploadedFile | UploadedFile[]> };
			badRequest: (message: string) => void;
		},
		next: () => Promise<void>,
	) => {
		const files = Object.values(ctx.request.files ?? {}).flat();
		for (const file of files.filter(isSvg)) {
			const problem = svgProblem(await readFile(file.filepath, "utf8"));
			if (problem) {
				return ctx.badRequest(
					`${file.originalFilename ?? "This SVG"} contains ${problem}, so it can't be uploaded. Export it again as a plain drawing (no scripts, links or embedded content).`,
				);
			}
		}
		await next();
	};

import { MAX_UPLOAD_BYTES } from "../utils/upload-limit";

/**
 * Hints under media fields: which formats the field takes (the upload allow-list in
 * config/plugins.ts, narrowed to the field's `allowedTypes`), and how to reorder several files.
 */
const FORMATS: Record<string, string> = {
	images: "JPG, PNG, WebP, AVIF, GIF or SVG",
	videos: "MP4 or WebM",
	files: "PDF",
	audios: "none (audio isn't accepted)",
};

const LABELS: Record<string, string> = {
	images: "Images",
	videos: "Videos",
	files: "Files",
	audios: "Audio",
};

/** The upload limit in the units the media library shows sizes in (1 MB = 1024 KB there). */
const MAX_SIZE = `${Math.floor(MAX_UPLOAD_BYTES / 1024 / 1024)} MB`;

export function mediaHint(attribute: {
	allowedTypes?: string[] | null;
	multiple?: boolean;
}): string {
	const types = attribute.allowedTypes?.length ? attribute.allowedTypes : Object.keys(FORMATS);
	const formats = types
		.filter((type) => type in FORMATS)
		.map((type) => `${LABELS[type]}: ${FORMATS[type]}`)
		.join(". ");
	const order = attribute.multiple
		? " To reorder, open the picker and drag the files in its “Selected assets” tab."
		: "";
	return `${formats}. Up to ${MAX_SIZE} each.${order}`;
}

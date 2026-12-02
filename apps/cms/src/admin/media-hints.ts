/**
 * Hints under media fields: which formats the field takes (the upload allow-list in
 * config/plugins.ts, narrowed to the field's `allowedTypes`), and how to reorder several files.
 */
const FORMATS: Record<string, string> = {
	images: "JPG, PNG, WebP, AVIF or GIF",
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

/** Must match MAX_UPLOAD_BYTES in src/utils/upload-limit.ts. */
const MAX_SIZE = "95 MB";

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

/**
 * A video's display size, read from its container's header: Strapi measures uploaded images
 * only, and the site needs a video's shape before it loads (to reserve the right space).
 *
 * Reads only what it needs through `read`, so a file in the bucket is fetched by range, never
 * whole. `null` when the size can't be found (an unknown or damaged file): the site then reserves
 * 16:9 and takes the file's shape once its metadata loads.
 */

export interface Dimensions {
	width: number;
	height: number;
}

/** Bytes `[start, start + length)` of the file, fewer at its end. */
export type ByteReader = (start: number, length: number) => Promise<Uint8Array>;

/** The largest MP4 `moov` box read whole (it holds the sample tables; long videos grow it). */
const MAX_MOOV_BYTES = 32 * 1024 * 1024;
/** How much of a WebM file is searched for its tracks (they come before the first cluster). */
const WEBM_HEAD_BYTES = 1024 * 1024;

export async function videoDimensions(
	mime: string,
	size: number,
	read: ByteReader,
): Promise<Dimensions | null> {
	if (mime === "video/mp4") return mp4Dimensions(size, read);
	if (mime === "video/webm") return webmDimensions(await read(0, WEBM_HEAD_BYTES));
	return null;
}

const text = (bytes: Uint8Array, start: number) =>
	String.fromCharCode(bytes[start], bytes[start + 1], bytes[start + 2], bytes[start + 3]);

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/**
 * MP4 (ISO base media): the top-level boxes are walked by their headers until `moov`, which may
 * sit at the end of the file; its video track's `tkhd` has the size, and a matrix that turns it
 * (phones store an upright video as a landscape one turned by 90°).
 */
async function mp4Dimensions(size: number, read: ByteReader): Promise<Dimensions | null> {
	let offset = 0;
	while (offset + 8 <= size) {
		const header = await read(offset, 16);
		if (header.length < 8) return null;
		let boxSize = view(header).getUint32(0);
		const type = text(header, 4);
		let headerSize = 8;
		if (boxSize === 1) {
			if (header.length < 16) return null;
			boxSize = Number(view(header).getBigUint64(8));
			headerSize = 16;
		} else if (boxSize === 0) {
			boxSize = size - offset;
		}
		if (boxSize < headerSize) return null;
		if (type === "moov") {
			if (boxSize > MAX_MOOV_BYTES) return null;
			const moov = await read(offset + headerSize, boxSize - headerSize);
			return trackDimensions(moov);
		}
		offset += boxSize;
	}
	return null;
}

/** The first track in `moov` with a size (audio tracks have none). */
function trackDimensions(moov: Uint8Array): Dimensions | null {
	for (const trak of children(moov, "trak")) {
		for (const tkhd of children(trak, "tkhd")) {
			const dimensions = tkhdDimensions(tkhd);
			if (dimensions) return dimensions;
		}
	}
	return null;
}

/** The bodies of the boxes of `type` directly inside `parent`. */
function* children(parent: Uint8Array, type: string): Generator<Uint8Array> {
	let offset = 0;
	while (offset + 8 <= parent.length) {
		const boxSize = view(parent).getUint32(offset);
		if (boxSize < 8 || offset + boxSize > parent.length) return;
		if (text(parent, offset + 4) === type) yield parent.subarray(offset + 8, offset + boxSize);
		offset += boxSize;
	}
}

function tkhdDimensions(tkhd: Uint8Array): Dimensions | null {
	const version = tkhd[0];
	// version + flags, times, track id, reserved, duration, reserved, layer, group, volume, reserved
	const matrixAt = 4 + (version === 1 ? 32 : 20) + 8 + 8;
	if (tkhd.length < matrixAt + 36 + 8) return null;
	const data = view(tkhd);
	const width = data.getUint32(matrixAt + 36) / 65536;
	const height = data.getUint32(matrixAt + 40) / 65536;
	if (width < 1 || height < 1) return null;
	// The matrix's a and b (16.16): a turn by 90° or 270° makes a 0 and b ±1.
	const a = data.getInt32(matrixAt);
	const b = data.getInt32(matrixAt + 4);
	const turned = a === 0 && b !== 0;
	return {
		width: Math.round(turned ? height : width),
		height: Math.round(turned ? width : height),
	};
}

/**
 * WebM (Matroska): EBML elements from the start of the file, into Segment › Tracks ›
 * TrackEntry › Video, whose display size (else its pixel size) is the shape.
 */
const EBML = {
	segment: 0x18538067,
	tracks: 0x1654ae6b,
	trackEntry: 0xae,
	video: 0xe0,
	pixelWidth: 0xb0,
	pixelHeight: 0xba,
	displayWidth: 0x54b0,
	displayHeight: 0x54ba,
	cluster: 0x1f43b675,
};
const CONTAINERS = new Set([EBML.segment, EBML.tracks, EBML.trackEntry, EBML.video]);

function webmDimensions(bytes: Uint8Array): Dimensions | null {
	const found: Record<number, number> = {};
	const walk = (start: number, end: number): boolean => {
		let offset = start;
		while (offset < end) {
			const id = vint(bytes, offset, true);
			if (!id || id.value === null) return false;
			const idValue = id.value;
			const length = vint(bytes, offset + id.length, false);
			if (!length) return false;
			const body = offset + id.length + length.length;
			// An unknown size (a live-written segment) runs to the end of what was read.
			const bodyEnd = length.value === null ? end : Math.min(end, body + length.value);
			if (idValue === EBML.cluster) return false;
			if (CONTAINERS.has(idValue)) {
				if (walk(body, bodyEnd)) return true;
				// One video track is enough.
				if (idValue === EBML.video && found[EBML.pixelWidth]) return true;
			} else if (idValue in EBML_SIZES) {
				found[idValue] = uint(bytes, body, bodyEnd);
			}
			if (length.value === null) return false;
			offset = bodyEnd;
		}
		return false;
	};
	walk(0, bytes.length);
	const width = found[EBML.displayWidth] || found[EBML.pixelWidth];
	const height = found[EBML.displayHeight] || found[EBML.pixelHeight];
	return width && height ? { width, height } : null;
}

const EBML_SIZES: Record<number, true> = {
	[EBML.pixelWidth]: true,
	[EBML.pixelHeight]: true,
	[EBML.displayWidth]: true,
	[EBML.displayHeight]: true,
};

/**
 * An EBML variable-length integer: its first byte's leading zeros give its length. IDs keep the
 * length marker; sizes drop it, and all ones means "unknown" (`null`).
 */
function vint(
	bytes: Uint8Array,
	offset: number,
	keepMarker: boolean,
): { value: number | null; length: number } | null {
	const first = bytes[offset];
	if (first === undefined || first === 0) return null;
	const length = Math.clz32(first) - 23;
	if (length > 8 || offset + length > bytes.length) return null;
	let value = keepMarker ? first : first & (0xff >> length);
	let allOnes = value === 0xff >> length;
	for (let index = 1; index < length; index++) {
		value = value * 256 + bytes[offset + index];
		allOnes &&= bytes[offset + index] === 0xff;
	}
	return { value: !keepMarker && allOnes ? null : value, length };
}

function uint(bytes: Uint8Array, start: number, end: number): number {
	let value = 0;
	for (let index = start; index < end; index++) value = value * 256 + bytes[index];
	return value;
}

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { videoDimensions } from "./video-dimensions.ts";

/** Reads from an in-memory file, counting the bytes read. */
function reader(bytes: Uint8Array) {
	const stats = { read: 0 };
	const read = async (start: number, length: number) => {
		const chunk = bytes.subarray(start, start + length);
		stats.read += chunk.length;
		return chunk;
	};
	return { read, stats };
}

const concat = (...parts: Uint8Array[]) => {
	const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
	let offset = 0;
	for (const part of parts) {
		out.set(part, offset);
		offset += part.length;
	}
	return out;
};

function box(type: string, ...body: Uint8Array[]) {
	const content = concat(...body);
	const out = new Uint8Array(8 + content.length);
	new DataView(out.buffer).setUint32(0, out.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(content, 8);
	return out;
}

/** A track header: `turn` is 0, 90 or 270 (the matrix phones write for an upright video). */
function tkhd(width: number, height: number, { version = 0, turn = 0 } = {}) {
	const matrixAt = 4 + (version === 1 ? 32 : 20) + 16;
	const body = new Uint8Array(matrixAt + 36 + 8);
	const data = new DataView(body.buffer);
	body[0] = version;
	const one = 0x10000;
	const [a, b, c, d] =
		turn === 90 ? [0, one, -one, 0] : turn === 270 ? [0, -one, one, 0] : [one, 0, 0, one];
	data.setInt32(matrixAt, a);
	data.setInt32(matrixAt + 4, b);
	data.setInt32(matrixAt + 12, c);
	data.setInt32(matrixAt + 16, d);
	data.setInt32(matrixAt + 32, 0x40000000);
	data.setUint32(matrixAt + 36, width * one);
	data.setUint32(matrixAt + 40, height * one);
	return box("tkhd", body);
}

const mp4 = (...boxes: Uint8Array[]) => concat(box("ftyp", new Uint8Array(8)), ...boxes);
const moov = (...tracks: Uint8Array[]) =>
	box("moov", box("mvhd", new Uint8Array(100)), ...tracks.map((track) => box("trak", track)));

const measure = async (mime: string, bytes: Uint8Array) =>
	videoDimensions(mime, bytes.length, reader(bytes).read);

describe("MP4", () => {
	it("reads the video track's size", async () => {
		assert.deepEqual(await measure("video/mp4", mp4(moov(tkhd(1920, 1080)))), {
			width: 1920,
			height: 1080,
		});
	});

	it("skips audio tracks (no size) and reads version 1 headers", async () => {
		const file = mp4(moov(tkhd(0, 0), tkhd(1080, 1920, { version: 1 })));
		assert.deepEqual(await measure("video/mp4", file), { width: 1080, height: 1920 });
	});

	it("turns the size of a video stored sideways (a phone's upright video)", async () => {
		for (const turn of [90, 270]) {
			assert.deepEqual(await measure("video/mp4", mp4(moov(tkhd(1920, 1080, { turn })))), {
				width: 1080,
				height: 1920,
			});
		}
	});

	it("finds the header after the media data, without reading the media", async () => {
		const media = box("mdat", new Uint8Array(500_000));
		const file = mp4(media, moov(tkhd(640, 360)));
		const { read, stats } = reader(file);
		assert.deepEqual(await videoDimensions("video/mp4", file.length, read), {
			width: 640,
			height: 360,
		});
		assert.ok(stats.read < 2_000, `read ${stats.read} bytes`);
	});

	it("gives up on a damaged file", async () => {
		const file = mp4(moov(tkhd(640, 360)));
		assert.equal(await measure("video/mp4", file.subarray(0, 40)), null);
		assert.equal(await measure("video/mp4", new Uint8Array(64)), null);
	});
});

/** An EBML element: its id's bytes as written, a one-byte size, the body. */
function element(id: number[], ...body: Uint8Array[]) {
	const content = concat(...body);
	return concat(new Uint8Array([...id, 0x80 | content.length]), content);
}
const uint = (id: number[], value: number) =>
	element(id, new Uint8Array([value >> 8, value & 0xff]));
/** A segment of unknown size, as a recorder writes it while the file is still growing. */
const segment = (...body: Uint8Array[]) =>
	concat(
		new Uint8Array([0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]),
		...body,
	);
const ebmlHeader = element(
	[0x1a, 0x45, 0xdf, 0xa3],
	element([0x42, 0x82], new TextEncoder().encode("webm")),
);
const tracks = (...video: Uint8Array[]) =>
	element(
		[0x16, 0x54, 0xae, 0x6b],
		element([0xae], element([0xd7], new Uint8Array([1])), element([0xe0], ...video)),
	);

describe("WebM", () => {
	it("reads the video track's pixel size", async () => {
		const file = concat(
			ebmlHeader,
			segment(element([0x15, 0x49, 0xa9, 0x66]), tracks(uint([0xb0], 360), uint([0xba], 640))),
		);
		assert.deepEqual(await measure("video/webm", file), { width: 360, height: 640 });
	});

	it("prefers the display size", async () => {
		const file = concat(
			ebmlHeader,
			segment(
				tracks(
					uint([0xb0], 720),
					uint([0xba], 576),
					uint([0x54, 0xb0], 1024),
					uint([0x54, 0xba], 576),
				),
			),
		);
		assert.deepEqual(await measure("video/webm", file), { width: 1024, height: 576 });
	});

	it("gives up when the tracks are missing", async () => {
		assert.equal(await measure("video/webm", concat(ebmlHeader, segment())), null);
	});
});

it("leaves other formats alone", async () => {
	assert.equal(await measure("video/quicktime", new Uint8Array(64)), null);
});

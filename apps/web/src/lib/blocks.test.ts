import { describe, expect, it, vi } from "vitest";
import { haloBody, placeholderMedia, tabsBody } from "#/mocks/fixtures";
import { anchorFromLabel, embedFor, isSafeHref, splitTabs, toBlocks } from "./blocks";

const resolve = (url: string) => (url.startsWith("/") ? `https://cms.test${url}` : url);
const design = [
	{ platform: "own-store" as const, url: "https://example.com/store/item", price: null },
];

describe("toBlocks", () => {
	it("maps every block type of the halo fixture, in order", () => {
		const blocks = toBlocks(haloBody("en"), { resolve, fallbackStoreLinks: design });
		expect(blocks.map((block) => block.type)).toEqual([
			"hero",
			"rich-text",
			"media-text",
			"image",
			"gallery",
			"video",
			"feature-grid",
			"specs",
			"steps",
			"large-heading",
			"store-cta",
		]);
		expect(new Set(blocks.map((block) => block.key)).size).toBe(blocks.length);
	});

	it("skips and reports unknown blocks and blocks without content", () => {
		const onSkip = vi.fn();
		const blocks = toBlocks(
			[
				{ __component: "blocks.carousel-3d", id: 1 },
				{
					__component: "blocks.hero",
					id: 2,
					heading: "  ",
					text: null,
					ctaLabel: null,
					ctaUrl: null,
				},
				{ __component: "blocks.rich-text", id: 3, body: "" },
				{ __component: "blocks.gallery", id: 4, heading: "G", items: [], layout: "row" },
				{
					__component: "blocks.video",
					id: 5,
					heading: null,
					embedUrl: "https://example.com/v",
					caption: null,
				},
				{ __component: "blocks.large-heading", id: 6, above: null, heading: "Kept", below: null },
			] as never,
			{ resolve, onSkip },
		);
		expect(blocks).toEqual([
			{
				key: "blocks.large-heading:6",
				type: "large-heading",
				above: null,
				heading: "Kept",
				below: null,
			},
		]);
		expect(onSkip.mock.calls.map(([component]) => component)).toEqual([
			"blocks.carousel-3d",
			"blocks.hero",
			"blocks.rich-text",
			"blocks.gallery",
			"blocks.video",
		]);
	});

	it("drops an unsafe call-to-action link but keeps the hero", () => {
		const [hero] = toBlocks(
			[
				{
					__component: "blocks.hero",
					id: 1,
					heading: "Hero",
					text: null,
					ctaLabel: "Go",
					ctaUrl: "javascript:alert(1)",
				},
			],
			{ resolve },
		);
		expect(hero).toMatchObject({ type: "hero", heading: "Hero", cta: null });
	});

	it("lines a hero's text up as chosen, left when unknown", () => {
		const align = (value: unknown) =>
			toBlocks([{ __component: "blocks.hero", id: 1, heading: "Hero", align: value }] as never, {
				resolve,
			})[0];
		expect(align("center")).toMatchObject({ align: "center" });
		expect(align(undefined)).toMatchObject({ align: "left" });
	});

	it("keeps a hero without a heading, and leaves out an empty one", () => {
		const hero = {
			__component: "blocks.hero" as const,
			heading: " ",
			ctaLabel: null,
			ctaUrl: null,
		};
		const onSkip = vi.fn();
		const blocks = toBlocks(
			[
				{ ...hero, id: 1, text: "Text" },
				{ ...hero, id: 2, text: null },
			] as never,
			{ resolve, onSkip },
		);
		expect(blocks).toMatchObject([{ type: "hero", heading: null, text: "Text" }]);
		expect(onSkip).toHaveBeenCalledExactlyOnceWith("blocks.hero", "empty");
	});

	it("maps an image block, and leaves out one without an image", () => {
		const image = (file: unknown, fullWidth: boolean | null) =>
			toBlocks([{ __component: "blocks.image", id: 1, image: file, fullWidth }] as never, {
				resolve,
			})[0];
		const file = placeholderMedia("image", 1920, 1080);
		expect(image(file, true)).toMatchObject({
			type: "image",
			fullWidth: true,
			image: { width: 1920 },
		});
		expect(image(file, null)).toMatchObject({ fullWidth: false });
		expect(image({ ...file, mime: "video/mp4" }, true)).toBeUndefined();
		expect(image(null, true)).toBeUndefined();
	});

	it("gives each anchor to the first block that asks, never one the page uses itself", () => {
		const anchors = toBlocks(
			[" hardware ", "hardware", "details", "main", "two words", "#steps", null].map(
				(anchor, id) => ({ __component: "blocks.rich-text", id, body: "Text", anchor }),
			) as never,
			{ resolve },
		).map((block) => block.anchor);
		expect(anchors).toEqual([
			"hardware",
			undefined,
			undefined,
			undefined,
			undefined,
			"steps",
			undefined,
		]);
	});

	it("gives steps anchors from the same names as blocks, the block's own first", () => {
		const step = (title: string, anchor: string | null) => ({
			id: 1,
			title,
			body: null,
			media: [],
			anchor,
		});
		const blocks = toBlocks(
			[
				{ __component: "blocks.rich-text", id: 1, body: "Text", anchor: "intro" },
				{
					__component: "blocks.steps",
					id: 2,
					heading: null,
					anchor: "assembly",
					items: [
						step("Base", " base "),
						step("Again", "assembly"),
						step("Taken", "intro"),
						step("Reserved", "details"),
						step("None", null),
						step("Lid", "lid"),
					],
				},
				{ __component: "blocks.rich-text", id: 3, body: "Text", anchor: "lid" },
			] as never,
			{ resolve },
		);
		const steps = blocks[1];
		expect(steps?.type === "steps" && steps.items.map((item) => item.anchor)).toEqual([
			"base",
			undefined,
			undefined,
			undefined,
			undefined,
			"lid",
		]);
		expect(blocks.map((block) => block.anchor)).toEqual(["intro", "assembly", undefined]);
	});

	it("shares anchors between calls for one page, the earlier call first", () => {
		const anchors = new Set<string>();
		const [hero] = toBlocks(
			[
				{
					__component: "blocks.hero",
					id: 1,
					heading: "Hero",
					text: null,
					ctaLabel: null,
					ctaUrl: null,
					media: null,
					anchor: "assembly",
				},
			] as never,
			{ resolve, anchors },
		);
		const [steps] = toBlocks(
			[
				{
					__component: "blocks.steps",
					id: 2,
					heading: null,
					anchor: "assembly",
					items: [{ id: 1, title: "Base", body: null, media: [], anchor: "assembly" }],
				},
			] as never,
			{ resolve, anchors },
		);
		expect(hero?.anchor).toBe("assembly");
		expect(steps?.anchor).toBeUndefined();
		expect(steps?.type === "steps" && steps.items[0]?.anchor).toBeUndefined();
		expect([...anchors]).toEqual(["assembly"]);
	});

	it("keeps the hero's media position, right when unknown", () => {
		const hero = (mediaPosition: string) =>
			toBlocks(
				[
					{
						__component: "blocks.hero",
						id: 1,
						heading: "Hero",
						text: null,
						mediaPosition: mediaPosition as "right",
						ctaLabel: null,
						ctaUrl: null,
					},
				],
				{ resolve },
			)[0];
		expect(hero("above")).toMatchObject({ mediaPosition: "above" });
		expect(hero("left")).toMatchObject({ mediaPosition: "left" });
		expect(hero("sideways")).toMatchObject({ mediaPosition: "right" });
	});

	it("gives a Store CTA without links the design's store links", () => {
		const cta = (
			links: {
				id: number;
				platform: "etsy";
				url: string;
				price: null;
				currency: null;
			}[],
		) =>
			toBlocks(
				[
					{
						__component: "blocks.store-cta",
						id: 1,
						heading: null,
						text: null,
						links,
						anchor: null,
					},
				],
				{
					resolve,
					fallbackStoreLinks: design,
				},
			)[0];
		expect(cta([])).toMatchObject({ links: design });
		expect(
			cta([
				{
					id: 1,
					platform: "etsy",
					url: "https://example.com/etsy",
					price: null,
					currency: null,
				},
			]),
		).toMatchObject({
			links: [{ platform: "etsy", url: "https://example.com/etsy", price: null }],
		});
		// No links anywhere: nothing to show.
		expect(
			toBlocks([{ __component: "blocks.store-cta", id: 1, heading: null, text: null, links: [] }], {
				resolve,
			}),
		).toEqual([]);
	});

	it("resolves media URLs and prefers an uploaded video file over an embed", () => {
		const file = {
			...placeholderMedia("clip"),
			url: "/uploads/clip.mp4",
			mime: "video/mp4",
		};
		const [video] = toBlocks(
			[
				{
					__component: "blocks.video",
					id: 1,
					heading: null,
					file,
					embedUrl: "https://youtu.be/aqz-KE-bpKQ",
					orientation: null,
					poster: null,
					caption: null,
				},
			],
			{ resolve },
		);
		expect(video).toMatchObject({
			type: "video",
			video: {
				type: "file",
				src: "https://cms.test/uploads/clip.mp4?v=mjuohs00",
				mime: "video/mp4",
			},
		});
	});

	it.each([
		["vertical", "vertical"],
		["horizontal", "horizontal"],
		[null, "horizontal"],
		["diagonal", "horizontal"],
	] as const)("maps an embed's orientation %s to %s", (orientation, expected) => {
		const [video] = toBlocks(
			[
				{
					__component: "blocks.video",
					id: 1,
					heading: null,
					file: null,
					embedUrl: "https://www.youtube.com/watch?v=mOFw8Q8zpjs",
					orientation: orientation as "vertical" | "horizontal" | null,
					poster: null,
					caption: null,
				},
			],
			{ resolve },
		);
		expect(video).toMatchObject({ type: "video", video: { type: "embed", orientation: expected } });
	});

	it("makes a YouTube Short vertical whatever the toggle says", () => {
		const [video] = toBlocks(
			[
				{
					__component: "blocks.video",
					id: 1,
					heading: null,
					file: null,
					embedUrl: "https://youtube.com/shorts/mOFw8Q8zpjs",
					orientation: "horizontal",
					poster: null,
					caption: null,
				},
			],
			{ resolve },
		);
		expect(video).toMatchObject({ video: { type: "embed", orientation: "vertical" } });
	});

	it.each([
		[null, null, "vertical", "horizontal"],
		[null, null, null, "horizontal"],
		[1080, 1920, "horizontal", "vertical"],
		[1920, 1080, "vertical", "horizontal"],
	] as const)(
		"orients an upload of %sx%s by its size, whatever the toggle (%s): %s",
		(width, height, orientation, expected) => {
			const file = { ...placeholderMedia("clip"), mime: "video/mp4", width, height };
			const [video] = toBlocks(
				[
					{
						__component: "blocks.video",
						id: 1,
						heading: null,
						file: file as typeof file & { width: number; height: number },
						embedUrl: null,
						orientation,
						poster: null,
						caption: null,
					},
				],
				{ resolve },
			);
			expect(video).toMatchObject({ video: { type: "file", orientation: expected } });
		},
	);

	it("tints a feature's icon unless switched off, and ignores an icon that is only a name", () => {
		const icon = placeholderMedia("icon", 48, 48);
		const [grid] = toBlocks(
			[
				{
					__component: "blocks.feature-grid",
					id: 1,
					heading: null,
					anchor: null,
					items: [
						{ id: 1, icon, tintIcon: true, title: "On", text: null },
						{ id: 2, icon, tintIcon: false, title: "Off", text: null },
						// A CMS from before the switch: on.
						{ id: 3, icon, tintIcon: null, title: "Default", text: null },
						// A CMS from before uploaded icons sends the icon's name.
						{ id: 4, icon: "star" as never, tintIcon: null, title: "Old", text: null },
					],
				},
			],
			{ resolve },
		);
		expect(grid).toMatchObject({
			type: "feature-grid",
			items: [
				{ title: "On", tint: true, icon: { width: 48, height: 48 } },
				{ title: "Off", tint: false, icon: { width: 48 } },
				{ title: "Default", tint: true, icon: { width: 48 } },
				{ title: "Old", icon: null },
			],
		});
	});

	it("shows each gallery file once", () => {
		const [gallery] = toBlocks(
			[
				{
					__component: "blocks.gallery",
					id: 1,
					heading: null,
					items: [placeholderMedia("a"), placeholderMedia("b"), placeholderMedia("a")],
					layout: "carousel",
				},
			],
			{ resolve },
		);
		expect(gallery?.type === "gallery" && gallery.items.map((item) => item.id)).toEqual([
			"media-a",
			"media-b",
		]);
	});

	it("leaves out files that are neither images nor videos", () => {
		const pdf = { ...placeholderMedia("doc"), mime: "application/pdf" };
		const [gallery] = toBlocks(
			[
				{
					__component: "blocks.gallery",
					id: 1,
					heading: null,
					items: [pdf, placeholderMedia("ok")],
					layout: null,
				},
			],
			{ resolve },
		);
		expect(gallery).toMatchObject({ type: "gallery", layout: "row" });
		expect(gallery?.type === "gallery" && gallery.items.map((item) => item.id)).toEqual([
			"media-ok",
		]);
	});
});

describe("several files", () => {
	const ids = (items: { id: string }[]) => items.map((item) => item.id);
	const wide = placeholderMedia("wide", 1600, 900);
	const square = placeholderMedia("square", 1000, 1000);
	const tall = placeholderMedia("tall", 900, 1200);

	it("gives a Media + text block its files in order, each once", () => {
		const [block] = toBlocks(
			[
				{
					__component: "blocks.media-text",
					id: 1,
					heading: "Heading",
					body: null,
					media: [square, wide, square, tall],
					mediaPosition: "left",
					anchor: null,
				},
			],
			{ resolve },
		);
		expect(block?.type === "media-text" && ids(block.media)).toEqual([
			square.documentId,
			wide.documentId,
			tall.documentId,
		]);
	});

	it("gives each step its files, also the one file of a CMS from before the field took several", () => {
		const [block] = toBlocks(
			[
				{
					__component: "blocks.steps",
					id: 1,
					heading: null,
					anchor: null,
					items: [
						{ id: 1, title: "Several", body: null, media: [wide, tall] },
						{ id: 2, title: "One", body: null, media: [square] },
						{ id: 3, title: "None", body: null, media: [] },
						{ id: 4, title: "Not populated", body: null },
						{ id: 5, title: "Older CMS", body: null, media: square },
						{ id: 6, title: "Older CMS, none", body: null, media: null },
					],
				},
			] as never,
			{ resolve },
		);
		expect(block?.type === "steps" && block.items.map((step) => ids(step.media))).toEqual([
			[wide.documentId, tall.documentId],
			[square.documentId],
			[],
			[],
			[square.documentId],
			[],
		]);
	});
});

describe("tabs", () => {
	const text = (id: number, anchor: string | null = null) =>
		({ __component: "blocks.rich-text", id, body: `Text ${id}`, anchor }) as const;
	const tab = (id: number, label: string, anchor: string | null = null) =>
		({ __component: "blocks.tab", id, label, anchor }) as const;
	const split = (raw: Parameters<typeof toBlocks>[0], onSkip?: () => void) =>
		splitTabs(toBlocks(raw, { resolve, onSkip }), onSkip);
	const ids = (blocks: { key: string }[]) => blocks.map((block) => block.key);

	it("makes an anchor from a label: lower case, no diacritics, dashes", () => {
		expect(anchorFromLabel("Návod ke stavbě")).toBe("navod-ke-stavbe");
		expect(anchorFromLabel("  Bill of materials (BOM) ")).toBe("bill-of-materials-bom");
		expect(anchorFromLabel("Žluťoučký kůň")).toBe("zlutoucky-kun");
		expect(anchorFromLabel("!!!")).toBe("tab");
	});

	it("keeps a body without tabs as it is", () => {
		const { intro, tabs } = split([text(1), text(2)]);
		expect(ids(intro)).toEqual(["blocks.rich-text:1", "blocks.rich-text:2"]);
		expect(tabs).toEqual([]);
	});

	it("puts the blocks before the first tab above the tabs, and each block in the tab before it", () => {
		const { intro, tabs } = split([
			text(1),
			tab(2, "Features", "features"),
			text(3),
			text(4),
			tab(5, "Build guide"),
			text(6),
		]);
		expect(ids(intro)).toEqual(["blocks.rich-text:1"]);
		expect(tabs.map(({ id, label }) => ({ id, label }))).toEqual([
			{ id: "features", label: "Features" },
			{ id: "build-guide", label: "Build guide" },
		]);
		expect(tabs.map((t) => ids(t.blocks))).toEqual([
			["blocks.rich-text:3", "blocks.rich-text:4"],
			["blocks.rich-text:6"],
		]);
	});

	it("leaves out and reports a tab without blocks, and one without a label", () => {
		const onSkip = vi.fn();
		const { tabs } = split(
			[
				tab(1, "One"),
				text(2),
				tab(3, "Empty"),
				tab(4, "  "),
				tab(5, "Two"),
				// Its only block can't render.
				tab(6, "Broken"),
				{ __component: "blocks.rich-text", id: 7, body: " ", anchor: null },
				tab(8, "Three"),
				text(9),
			],
			onSkip,
		);
		expect(tabs.map((t) => t.id)).toEqual(["one", "three"]);
		expect(onSkip).toHaveBeenCalledWith("blocks.tab", '"Empty" has no blocks');
		expect(onSkip).toHaveBeenCalledWith("blocks.tab", '"Two" has no blocks');
		expect(onSkip).toHaveBeenCalledWith("blocks.tab", "no label");
		expect(onSkip).toHaveBeenCalledWith("blocks.tab", '"Broken" has no blocks');
	});

	it("shows the blocks of a single tab without tabs", () => {
		const { intro, tabs } = split([text(1), tab(2, "Only"), text(3), tab(4, "Empty")]);
		expect(ids(intro)).toEqual(["blocks.rich-text:1", "blocks.rich-text:3"]);
		expect(tabs).toEqual([]); // A link to the tab lands on its first block.
		expect(intro[1]?.anchor).toBe("only");
		// One with its own anchor keeps it.
		const own = split([tab(1, "Only"), text(2, "mine")]).intro;
		expect(own[0]?.anchor).toBe("mine");
	});

	it("gives every tab a unique anchor, its own when free, else one from its label", () => {
		const { tabs } = split([
			text(1, "guide"),
			tab(2, "Guide", "guide"),
			text(3),
			tab(4, "Guide"),
			text(5),
			tab(6, "Details"),
			text(7),
			tab(8, "Specs", "two words"),
			text(9),
		]);
		// "guide" is the text's; "details" is the page's own.
		expect(tabs.map((t) => t.id)).toEqual(["guide-2", "guide-3", "details-2", "specs"]);
	});

	it("splits the tabbed fixture like a design with a build guide", () => {
		const { intro, tabs } = splitTabs(toBlocks(tabsBody("cs"), { resolve }));
		expect(intro.map((block) => block.type)).toEqual(["hero", "gallery", "feature-grid"]);
		expect(tabs.map((t) => t.id)).toEqual([
			"features",
			"bill-of-materials",
			"build-guide",
			"cs-resources",
		]);
	});
});

describe("embedFor", () => {
	it.each([
		"https://www.youtube.com/watch?v=aqz-KE-bpKQ",
		"https://youtube.com/watch?v=aqz-KE-bpKQ&t=10s",
		"https://m.youtube.com/watch?v=aqz-KE-bpKQ",
		"https://youtu.be/aqz-KE-bpKQ?si=abc",
		"https://www.youtube.com/embed/aqz-KE-bpKQ",
		"https://www.youtube.com/shorts/aqz-KE-bpKQ",
		"https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ",
	])("plays %s from youtube-nocookie.com", (url) => {
		expect(embedFor(url)).toEqual({
			provider: "youtube",
			url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
			embedUrl: "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0",
		});
	});

	it.each([
		"https://vimeo.com/76979871",
		"https://vimeo.com/channels/staffpicks/76979871",
		"https://vimeo.com/groups/name/videos/76979871",
		"https://player.vimeo.com/video/76979871",
	])("plays %s from Vimeo without tracking", (url) => {
		expect(embedFor(url)).toEqual({
			provider: "vimeo",
			url: "https://vimeo.com/76979871",
			embedUrl: "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1",
		});
	});

	it.each([
		"https://vimeo.com/76979871/abc123ef",
		"https://player.vimeo.com/video/76979871?h=abc123ef",
	])("keeps the privacy hash of the unlisted Vimeo video %s", (url) => {
		expect(embedFor(url)).toEqual({
			provider: "vimeo",
			url: "https://vimeo.com/76979871/abc123ef",
			embedUrl: "https://player.vimeo.com/video/76979871?h=abc123ef&autoplay=1&dnt=1",
		});
	});

	it.each([
		"https://vimeo.com/showcase/11111",
		"https://vimeo.com/album/11111",
		"https://example.com/watch?v=aqz-KE-bpKQ",
		"https://www.youtube.com/watch?v=short",
		"https://www.youtube.com/@channel",
		"https://vimeo.com/about",
		"javascript:alert(1)",
		"not a url",
	])("rejects %s", (url) => {
		expect(embedFor(url)).toBeNull();
	});
});

describe("isSafeHref", () => {
	it("accepts http(s) URLs and paths on this site", () => {
		expect(isSafeHref("https://example.com")).toBe(true);
		expect(isSafeHref("/en/category/a")).toBe(true);
	});

	it("rejects other protocols and protocol-relative URLs", () => {
		expect(isSafeHref("javascript:alert(1)")).toBe(false);
		expect(isSafeHref("//evil.example")).toBe(false);
		// Browsers read a backslash after the slash as a second slash.
		expect(isSafeHref("/\\evil.example")).toBe(false);
		expect(isSafeHref("/\\/evil.example")).toBe(false);
		expect(isSafeHref("mailto:a@example.com")).toBe(false);
	});
});

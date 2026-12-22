import { DEFAULT_LOCALE } from "../locales";
import { mediaHint } from "./media-hints";

interface Attribute {
	type: string;
	allowedTypes?: string[] | null;
	multiple?: boolean;
	component?: string;
	pluginOptions?: { i18n?: { localized?: boolean } };
}

interface Field {
	name: string;
	attribute: Attribute;
	hint?: string;
	labelAction?: unknown;
	disabled?: boolean;
}

type Row = Field[];

interface EditLayout {
	layout: Row[][];
	components: Record<string, { layout: Row[] }>;
}

interface HookPayload {
	layout: EditLayout;
	query: { plugins?: { i18n?: { locale?: string } } };
}

const SHARED_HINT = "Shared by all languages. Edit it in English.";
const DESIGN_VIDEO_HINT =
	"Shown above the description of a standard design. Halo designs place videos as Video blocks in the body.";

const VIDEO_ORIENTATION_HINT =
	"For YouTube/Vimeo links: set Vertical for a video filmed upright, so it plays in a 9:16 player. Shorts links are vertical anyway, and uploaded files keep their own shape.";

const RICH_LANE_MEDIA_POSITION_HINT =
	"Which side of the lane the image or video is on. The title and text are centred above the designs beside it. On phones it is always a banner above them.";

const RICH_LANE_MEDIA_HINT =
	"Shown in a column beside the designs, a little taller than the lane and cropped to fill it, fading into white towards the designs: keep the subject on the side away from them. Videos play by themselves, silent and on an endless loop. On phones it is a banner above the title, fading into white at the bottom.";

const RICH_LANE_CTA_URL_HINT =
	"Where the button below the designs leads: a page of this site (e.g. /en/category/…) or a full https:// link. The button shows only with both a label and a link.";

const DETAILS_POSITION_HINT =
	"Halo designs only: where the gallery, title, text and store buttons go. Top: above the body blocks. Bottom: below them. Hidden: only the blocks show. A button can link to them with #details.";

const ACCENT_COLOR_HINT =
	"Halo designs only: the colour of this page's buttons, links, icons and step numbers, instead of the site's blue. Buttons and step numbers use it as it is, with white or black text, whichever reads better. Links and other text in it are shown a shade darker when it is too light to read on white. Empty: the site's blue.";

const RELATED_DESIGNS_HINT =
	"Optional. The designs shown under “Related designs”, in this order, instead of the ones picked automatically from the same category. Only published designs show, each in the languages it is translated to (a language with none of them translated has no such section).";

const SHOW_RELATED_DESIGNS_HINT =
	"Off: no “Related designs” section on this design's page, neither the ones picked above nor automatic ones.";

/** A Media + text block's or a step's files: one, or several as a carousel. */
const carouselHint = (required: boolean) =>
	`${required ? "At least one image or video." : "Optional. One or more images or videos."} Several become a carousel with thumbnails, in this order. A click on an image opens it full screen.`;

const ANCHOR_HINT =
	"Optional. A name to link to this block with, e.g. “hardware” for a button that leads to #hardware. Lowercase letters, numbers and dashes, each name once per page (“details” is taken by the design's gallery and store buttons).";

/** Hints for a document's own fields, by field name. */
const ROOT_HINTS: Record<string, string> = {
	detailsPosition: DETAILS_POSITION_HINT,
	accentColor: ACCENT_COLOR_HINT,
	relatedDesigns: RELATED_DESIGNS_HINT,
	showRelatedDesigns: SHOW_RELATED_DESIGNS_HINT,
};

/** Hints for the fields of one component, by component and field name. */
const COMPONENT_HINTS: Record<string, Record<string, string>> = {
	"blocks.video": { orientation: VIDEO_ORIENTATION_HINT },
	"blocks.gallery": {
		layout:
			"Row: every file whole at its own shape, all the same height, on one line that scrolls sideways. Carousel: one large file at a time with thumbnails, like a design's own gallery. A click on an image opens it full screen either way.",
	},
	"blocks.feature-item": {
		icon: "Optional. Shown 48 px tall above the title. SVG works best; an SVG with scripts or links to other files is refused.",
		tintIcon:
			"On: the icon is filled with the page's accent colour (the site's blue, or a halo design's own), using its shape only; best for one-colour icons. Off: shown in its own colours.",
	},
	"blocks.rich-design-lane": {
		media: RICH_LANE_MEDIA_HINT,
		mediaPosition: RICH_LANE_MEDIA_POSITION_HINT,
		ctaUrl: RICH_LANE_CTA_URL_HINT,
	},
	"blocks.hero": {
		align: "How the heading, text and button line up. On phones the button is centered either way.",
		ctaUrl:
			"A full https:// link, a page of this site (e.g. /en/category/…) or a block on the same page (e.g. #details). The button shows only with both a label and a link.",
	},
	"blocks.tab": {
		label:
			"The tab's name, e.g. “Build guide”. The blocks below this one, up to the next Tab, show in this tab; blocks above the first Tab show above the tabs, always open. On phones the tabs are sections that open one at a time. A tab with no blocks doesn't show, and with only one tab its blocks show without a tab.",
		anchor:
			"Optional. The tab's name in links: ?tab=build-guide opens it, and so does a button that leads to #build-guide. Lowercase letters, numbers and dashes. Empty: made from the label.",
	},
	"blocks.media-text": {
		media: carouselHint(true),
	},
	"blocks.step": {
		media: carouselHint(false),
		anchor:
			"Optional. A name to link to this step with, e.g. “glue-the-base” for a link that leads to #glue-the-base. Lowercase letters, numbers and dashes, each name once per page, blocks and steps together (“details” is taken by the design's gallery and store buttons).",
	},
	"blocks.image": {
		fullWidth:
			"On: edge to edge across the whole screen. Off: within the page column, never enlarged or taller than the screen.",
	},
	"shared.store-link": {
		platform:
			"Coming soon: a disabled “Coming soon” button, without a store, until the design is out. Its link and price aren't used.",
		url: "Required, except for Coming soon.",
	},
};

/** The design's own video (a Video block as a field; only designs have one). */
const isDesignVideo = (field: Field) =>
	field.name === "video" && field.attribute.component === "blocks.video";

/**
 * Slug and relations marked `localized: false`, which Strapi 5 treats as per-locale anyway.
 * `src/locale-sync.ts` keeps them equal across locales, so they're edited in the default locale.
 */
const isSharedField = (attribute: Attribute) =>
	(attribute.type === "uid" || attribute.type === "relation") &&
	attribute.pluginOptions?.i18n?.localized === false;

function withHint(field: Field, hint: string): Field {
	return { ...field, hint: field.hint ? `${field.hint} ${hint}` : hint };
}

/**
 * Edit-view tweaks:
 * - shared fields (slug, relations) look and behave like Strapi's own shared fields (kind,
 *   cover…): i18n calls every uid and relation "unique for the selected locale" whatever the
 *   schema says, so they get the label action i18n gives those fields instead (no icon in the
 *   default locale, a lock in the others), and are read-only outside the default locale, where
 *   `src/locale-sync.ts` copies them from. Not on a create page, where a document that only
 *   exists in another locale needs them filled in;
 * - media fields say which formats they take and how to reorder several files;
 * - the standard content's position, the accent colour, related designs, anchors, images and
 *   coming-soon links say what they do;
 * - the design's video says where it shows, a video's orientation what it is for, and a rich
 *   lane's media how it is cropped, where it sits, and what its text colour applies to.
 */
function mutateEditViewLayout({ layout, query }: HookPayload): HookPayload {
	const locale = query.plugins?.i18n?.locale;
	const locked =
		locale !== undefined &&
		locale !== DEFAULT_LOCALE &&
		!window.location.pathname.endsWith("/create");
	// The label action of a field Strapi itself shares (this hook runs after i18n's).
	const sharedLabelAction = layout.layout
		.flat(2)
		.find(
			(field) =>
				!isSharedField(field.attribute) &&
				field.attribute.pluginOptions?.i18n?.localized === false &&
				field.labelAction,
		)?.labelAction;

	const rootField = (field: Field): Field => {
		const decorated = isDesignVideo(field)
			? withHint(field, DESIGN_VIDEO_HINT)
			: Object.hasOwn(ROOT_HINTS, field.name)
				? withHint(field, ROOT_HINTS[field.name] as string)
				: mediaField(field);
		if (!isSharedField(field.attribute)) return decorated;
		if (!locked) return { ...decorated, labelAction: sharedLabelAction };
		// Without a field of Strapi's own to take the lock from (e.g. Tag, Home), a hint says why.
		const explained = sharedLabelAction ? decorated : withHint(decorated, SHARED_HINT);
		return { ...explained, labelAction: sharedLabelAction, disabled: true };
	};

	return {
		query,
		layout: {
			...layout,
			layout: layout.layout.map((panel) => panel.map((row) => row.map(rootField))),
			components: Object.fromEntries(
				Object.entries(layout.components).map(([uid, component]) => [
					uid,
					{
						...component,
						layout: component.layout.map((row) =>
							row.map((field) => {
								const hint =
									COMPONENT_HINTS[uid]?.[field.name] ??
									(uid.startsWith("blocks.") && field.name === "anchor" ? ANCHOR_HINT : undefined);
								return hint ? withHint(mediaField(field), hint) : mediaField(field);
							}),
						),
					},
				]),
			),
		},
	};
}

function mediaField(field: Field): Field {
	return field.attribute.type === "media" ? withHint(field, mediaHint(field.attribute)) : field;
}

export default {
	config: {},
	// In bootstrap, which runs after the plugins' bootstrap: the i18n plugin decorates the labels
	// in its own hook there, so this one has to come after it to take its icons off.
	bootstrap(app: { registerHook(name: string, fn: (payload: HookPayload) => HookPayload): void }) {
		app.registerHook("Admin/CM/pages/EditView/mutate-edit-view-layout", mutateEditViewLayout);
	},
};

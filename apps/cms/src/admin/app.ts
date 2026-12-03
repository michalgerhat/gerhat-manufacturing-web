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
		const decorated = isDesignVideo(field) ? withHint(field, DESIGN_VIDEO_HINT) : mediaField(field);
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
							row.map((field) =>
								uid === "blocks.video" && field.name === "orientation"
									? withHint(field, VIDEO_ORIENTATION_HINT)
									: uid === "blocks.rich-design-lane" && field.name === "media"
										? withHint(mediaField(field), RICH_LANE_MEDIA_HINT)
										: uid === "blocks.rich-design-lane" && field.name === "mediaPosition"
											? withHint(field, RICH_LANE_MEDIA_POSITION_HINT)
											: uid === "blocks.rich-design-lane" && field.name === "ctaUrl"
												? withHint(field, RICH_LANE_CTA_URL_HINT)
												: mediaField(field),
							),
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

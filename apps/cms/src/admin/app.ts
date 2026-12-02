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
	disabled?: boolean;
	labelAction?: unknown;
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
	"Vertical shows a narrower 9:16 player: set it for videos filmed upright (phone videos). YouTube Shorts links are vertical whatever is set here.";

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
 * - outside the default locale, shared fields are read-only, with a hint instead of i18n's
 *   misleading "unique for the selected locale" icon. Not on a create page, where a document
 *   that only exists in another locale needs them filled in;
 * - media fields say which formats they take and how to reorder several files;
 * - the design's video says where it shows, and a video's orientation when to set it.
 */
function mutateEditViewLayout({ layout, query }: HookPayload): HookPayload {
	const locale = query.plugins?.i18n?.locale;
	const lockShared =
		locale !== undefined &&
		locale !== DEFAULT_LOCALE &&
		!window.location.pathname.endsWith("/create");

	const rootField = (field: Field): Field => {
		const decorated = isDesignVideo(field) ? withHint(field, DESIGN_VIDEO_HINT) : mediaField(field);
		if (!lockShared || !isSharedField(field.attribute)) return decorated;
		return { ...withHint(decorated, SHARED_HINT), disabled: true, labelAction: undefined };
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
	register(app: { registerHook(name: string, fn: (payload: HookPayload) => HookPayload): void }) {
		app.registerHook("Admin/CM/pages/EditView/mutate-edit-view-layout", mutateEditViewLayout);
	},
};

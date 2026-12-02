/**
 * Schema-driven helpers for copying a document between locales: what to populate, which fields
 * are shared or localized, and how to turn a populated entry back into document-service data.
 * Pure (the schema lookup is passed in), so the middleware in `locale-sync.ts` stays small.
 */

export interface Attribute {
	type: string;
	multiple?: boolean;
	repeatable?: boolean;
	component?: string;
	components?: string[];
	relation?: string;
	visible?: boolean;
	pluginOptions?: { i18n?: { localized?: boolean } };
}

export interface Model {
	attributes: Record<string, Attribute>;
}

/** Looks up a content type or component schema by uid. */
export type GetModel = (uid: string) => Model;

/** Strapi's own fields, never copied. */
const SYSTEM_FIELDS = new Set([
	"id",
	"documentId",
	"locale",
	"localizations",
	"createdAt",
	"updatedAt",
	"publishedAt",
	"createdBy",
	"updatedBy",
]);

function copyable(model: Model): [string, Attribute][] {
	return Object.entries(model.attributes).filter(
		([name, attribute]) => !SYSTEM_FIELDS.has(name) && attribute.visible !== false,
	);
}

/**
 * Fields shared by every locale that Strapi itself treats as per-locale: `uid` and relation
 * fields marked `localized: false`. Strapi 5 ignores that flag on them (it syncs only scalars,
 * media and components), so `locale-sync.ts` keeps them equal, and the admin locks them outside
 * the default locale (`src/admin/app.ts`).
 */
export function sharedFields(model: Model): string[] {
	return copyable(model)
		.filter(
			([, attribute]) =>
				(attribute.type === "uid" || attribute.type === "relation") &&
				attribute.pluginOptions?.i18n?.localized === false,
		)
		.map(([name]) => name);
}

/** Fields with their own value per locale (text, specs, body blocks, SEO). */
export function localizedFields(model: Model): string[] {
	return copyable(model)
		.filter(([, attribute]) => attribute.pluginOptions?.i18n?.localized === true)
		.map(([name]) => name);
}

type Populate = Record<string, unknown>;

/** A `populate` that loads every field, component, block, media and relation of the model. */
export function deepPopulate(model: Model, getModel: GetModel, fields?: string[]): Populate {
	const populate: Populate = {};
	for (const [name, attribute] of copyable(model)) {
		if (fields && !fields.includes(name)) continue;
		switch (attribute.type) {
			case "media":
				populate[name] = true;
				break;
			case "relation":
				populate[name] = { fields: ["documentId"] };
				break;
			case "component":
				populate[name] = nested(getModel(attribute.component as string), getModel);
				break;
			case "dynamiczone":
				populate[name] = {
					on: Object.fromEntries(
						(attribute.components ?? []).map((uid) => [uid, nested(getModel(uid), getModel)]),
					),
				};
				break;
		}
	}
	return populate;
}

function nested(model: Model, getModel: GetModel): true | { populate: Populate } {
	const populate = deepPopulate(model, getModel);
	return Object.keys(populate).length > 0 ? { populate } : true;
}

type Entry = Record<string, unknown>;
type WithId = { id: number };
type WithDocumentId = { documentId: string };

/**
 * Turns a populated entry into data for `documents().create/update`: ids dropped, media as file
 * ids, relations as documentIds, components and blocks recursively. Keys follow the schema's
 * order, so two normalized entries can be compared as JSON.
 */
export function toData(
	model: Model,
	entry: Entry | null | undefined,
	getModel: GetModel,
	fields?: string[],
): Entry {
	const data: Entry = {};
	if (!entry) return data;
	for (const [name, attribute] of copyable(model)) {
		if (fields && !fields.includes(name)) continue;
		const value = entry[name];
		if (value === undefined) continue;
		data[name] = toValue(attribute, value, getModel);
	}
	return data;
}

function toValue(attribute: Attribute, value: unknown, getModel: GetModel): unknown {
	if (value === null) return null;
	switch (attribute.type) {
		case "media":
			return Array.isArray(value)
				? (value as WithId[]).map((file) => file.id)
				: (value as WithId).id;
		case "relation":
			return Array.isArray(value)
				? (value as WithDocumentId[]).map((related) => related.documentId)
				: (value as WithDocumentId).documentId;
		case "component": {
			const component = getModel(attribute.component as string);
			return Array.isArray(value)
				? (value as Entry[]).map((item) => toData(component, item, getModel))
				: toData(component, value as Entry, getModel);
		}
		case "dynamiczone":
			return (value as Entry[]).map((block) => ({
				__component: block.__component,
				...toData(getModel(block.__component as string), block, getModel),
			}));
		default:
			return value;
	}
}

import type { Core, UID } from "@strapi/strapi";

/**
 * Non-localized relation fields per content type.
 *
 * Strapi 5 copies non-localized scalars and components to the other locales of a document,
 * but not relations. This middleware fills that gap for drafts: after a locale's draft is
 * created or updated, the same relation values are written to the drafts of the document's
 * other existing locales, so editors see one consistent set of categories/tags in every locale.
 *
 * Published versions of other locales are not touched (that would also publish their pending
 * text edits). The web app therefore reads relations from the default locale's published version.
 */
export const SHARED_RELATIONS: Partial<Record<UID.ContentType, readonly string[]>> = {
	"api::project.project": ["categories", "primaryCategory", "tags"],
	"api::category.category": ["parent"],
	"api::home.home": ["featuredProjects", "featuredCategories"],
};

type RelationValue = { documentId: string } | { documentId: string }[] | null | undefined;

/** Converts a populated relation into a `set` payload, which replaces the relation entirely. */
export function toSetPayload(value: RelationValue): { set: string[] } {
	if (Array.isArray(value)) return { set: value.map((entry) => entry.documentId) };
	return { set: value ? [value.documentId] : [] };
}

/** documentIds currently being synced, so the updates made here don't trigger another sync. */
const syncing = new Set<string>();

export function registerLocaleSync(strapi: Core.Strapi) {
	strapi.documents.use(async (context, next) => {
		const result = await next();

		const fields = SHARED_RELATIONS[context.uid as UID.ContentType];
		if (!fields || (context.action !== "create" && context.action !== "update")) return result;

		const documentId = (result as { documentId?: string } | null)?.documentId;
		const params = context.params as { locale?: string; data?: Record<string, unknown> };
		const touched = fields.filter((field) => params.data && field in params.data);
		if (!documentId || touched.length === 0 || syncing.has(documentId)) return result;

		const uid = context.uid as UID.ContentType;
		const sourceLocale =
			params.locale ?? (await strapi.plugin("i18n").service("locales").getDefaultLocale());

		syncing.add(documentId);
		try {
			const source = (await strapi.documents(uid).findOne({
				documentId,
				locale: sourceLocale,
				status: "draft",
				populate: Object.fromEntries(touched.map((field) => [field, { fields: ["documentId"] }])),
			})) as Record<string, RelationValue> | null;
			if (!source) return result;

			const rows = (await strapi.db.query(uid).findMany({
				where: { documentId },
				select: ["locale"],
			})) as { locale: string }[];
			const otherLocales = [...new Set(rows.map((row) => row.locale))].filter(
				(locale) => locale !== sourceLocale,
			);

			const data = Object.fromEntries(touched.map((field) => [field, toSetPayload(source[field])]));
			for (const locale of otherLocales) {
				// Explicit draft: never write (or publish) another locale's published version.
				await strapi.documents(uid).update({ documentId, locale, status: "draft", data } as never);
			}
		} finally {
			syncing.delete(documentId);
		}

		return result;
	});
}

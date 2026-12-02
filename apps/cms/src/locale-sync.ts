import type { Core, UID } from "@strapi/strapi";
import {
	deepPopulate,
	type GetModel,
	localizedFields,
	type Model,
	sharedFields,
	toData,
} from "./locale-copy";
import { DEFAULT_LOCALE, LOCALES } from "./locales";

/**
 * Keeps the locales of a document together (see CLAUDE.md, "CMS rules"):
 *
 * - **Shared fields** (slug and relations marked `localized: false`, see `sharedFields`): Strapi 5
 *   syncs non-localized scalars, media and components across locales, but not these. They're
 *   edited in the default locale, whose values are written to the other locales' drafts. Saving
 *   another locale takes them from the default locale, whatever the form sent.
 * - **Missing locales**: saving the default locale creates every missing locale as a full copy.
 * - **Untranslated copies**: a locale whose localized fields still equal the default locale's
 *   (nobody translated it yet) follows the default locale: its draft takes the new text on every
 *   save, and it is published with the default locale. Publishing the default locale also
 *   publishes a locale that has no published version. Once someone edits its text, a locale is
 *   independent and published on its own.
 *
 * Published versions of other locales are only written by publishing them, never directly.
 * Unpublishing the default locale leaves the others alone: the site lists content from the
 * default locale, so it disappears in every language anyway.
 */

type Entry = Record<string, unknown>;
type Params = { documentId?: string; locale?: unknown; status?: string; data?: Entry };
/** The document-service calls used here, loosely typed: the uid is only known at runtime. */
interface Documents {
	findOne(params: unknown): Promise<unknown>;
	update(params: unknown): Promise<unknown>;
	publish(params: unknown): Promise<unknown>;
}
interface Row {
	documentId: string;
	locale: string;
	publishedAt: string | null;
}

const SITE_LOCALES = LOCALES.map((locale) => locale.code) as string[];

/** documentIds being synced, so the writes made here don't trigger another sync. */
const syncing = new Set<string>();

/** Every localized site content type (`api::…`). */
function isLocalizedType(strapi: Core.Strapi, uid: string): boolean {
	const model = strapi.contentTypes[uid as UID.ContentType] as
		| { pluginOptions?: { i18n?: { localized?: boolean } } }
		| undefined;
	return uid.startsWith("api::") && model?.pluginOptions?.i18n?.localized === true;
}

function helpers(strapi: Core.Strapi, uid: UID.ContentType) {
	const getModel: GetModel = (name) => strapi.getModel(name as UID.Schema) as unknown as Model;
	const model = getModel(uid);
	const docs = strapi.documents(uid) as unknown as Documents;
	const shared = sharedFields(model);
	const localized = localizedFields(model);

	const find = (
		documentId: string,
		locale: string,
		status: "draft" | "published",
		fields?: string[],
	) =>
		docs.findOne({
			documentId,
			locale,
			status,
			populate: deepPopulate(model, getModel, fields),
		}) as Promise<Entry | null>;

	return {
		shared,
		localized,
		/** The localized fields of a version, normalized for comparison. */
		async text(documentId: string, locale: string, status: "draft" | "published" = "draft") {
			const entry = await find(documentId, locale, status, localized);
			return entry ? JSON.stringify(toData(model, entry, getModel, localized)) : null;
		},
		/** Document-service data of a version, limited to `fields`. */
		async data(documentId: string, locale: string, fields?: string[]) {
			return toData(model, await find(documentId, locale, "draft", fields), getModel, fields);
		},
		rows: (documentId: string) =>
			strapi.db.query(uid).findMany({
				where: { documentId },
				select: ["documentId", "locale", "publishedAt"],
			}) as Promise<Row[]>,
		writeDraft: (documentId: string, locale: string, data: Entry) =>
			docs.update({ documentId, locale, status: "draft", data }),
		publish: (documentId: string, locale: string) => docs.publish({ documentId, locale }),
	};
}

type Helpers = ReturnType<typeof helpers>;

/** Fields of `uid` that are shared relations (not the slug). */
function relationFields(strapi: Core.Strapi, h: Helpers, uid: string): string[] {
	return h.shared.filter((field) => !isUidField(strapi, uid, field));
}

/** Writes `locale` as a copy of the default locale's draft, without the shared relations. */
async function copyWithoutRelations(
	strapi: Core.Strapi,
	h: Helpers,
	uid: string,
	documentId: string,
	locale: string,
) {
	const relations = relationFields(strapi, h, uid);
	const all = await h.data(documentId, DEFAULT_LOCALE);
	await h.writeDraft(
		documentId,
		locale,
		Object.fromEntries(Object.entries(all).filter(([field]) => !relations.includes(field))),
	);
}

/**
 * Creates `locale` as a copy of the default locale's draft. Shared relations go in a second write
 * that may fail (a related entry missing in that locale), so the copy itself always exists.
 */
async function createCopy(
	strapi: Core.Strapi,
	h: Helpers,
	uid: string,
	documentId: string,
	locale: string,
) {
	await copyWithoutRelations(strapi, h, uid, documentId, locale);
	await copyRelations(strapi, h, uid, documentId, locale);
	strapi.log.info(`[locale-sync] ${uid} ${documentId}: created ${locale} from ${DEFAULT_LOCALE}`);
}

async function copyRelations(
	strapi: Core.Strapi,
	h: Helpers,
	uid: string,
	documentId: string,
	locale: string,
) {
	const relations = relationFields(strapi, h, uid);
	if (relations.length === 0) return;
	try {
		await h.writeDraft(documentId, locale, await h.data(documentId, DEFAULT_LOCALE, relations));
	} catch (error) {
		strapi.log.warn(
			`[locale-sync] ${uid} ${documentId}: relations not copied to ${locale}: ${String(error)}`,
		);
	}
}

function isUidField(strapi: Core.Strapi, uid: string, field: string): boolean {
	const model = strapi.getModel(uid as UID.ContentType) as unknown as Model;
	return model.attributes[field]?.type === "uid";
}

export function registerLocaleSync(strapi: Core.Strapi) {
	strapi.documents.use(async (context, next) => {
		const { uid, action } = context;
		if (
			!["create", "update", "publish"].includes(action) ||
			!isLocalizedType(strapi, uid) ||
			syncing.has((context.params as Params).documentId ?? "")
		) {
			return next();
		}

		const params = context.params as Params;
		// Bulk actions over several locales (`'*'`, arrays) are left alone: only a site locale (or
		// none, meaning the default) is synced.
		const locale = params.locale ?? DEFAULT_LOCALE;
		if (typeof locale !== "string" || !SITE_LOCALES.includes(locale)) return next();
		const h = helpers(strapi, uid as UID.ContentType);
		const isDefault = locale === DEFAULT_LOCALE;

		// Outside the default locale, shared fields always come from the default locale, never from
		// the form: the slug is set here, relations are copied after the save (that copy may fail
		// on a related entry missing in this locale without failing the save).
		let copyRelationsAfter = false;
		if (!isDefault && action !== "publish" && params.data && params.documentId) {
			const data = params.data;
			const rows = await h.rows(params.documentId);
			if (rows.some((row) => row.locale === DEFAULT_LOCALE)) {
				const isNewLocale = !rows.some((row) => row.locale === locale);
				const relations = relationFields(strapi, h, uid);
				copyRelationsAfter = isNewLocale || relations.some((field) => field in data);
				for (const field of relations) delete data[field];
				const slugs = h.shared.filter((field) => !relations.includes(field));
				Object.assign(data, await h.data(params.documentId, DEFAULT_LOCALE, slugs));
			}
		}

		// The default locale's text before this save, to tell untranslated copies apart.
		const textBefore =
			isDefault && action === "update" && params.documentId
				? await h.text(params.documentId, DEFAULT_LOCALE)
				: null;

		const result = await next();

		const documentId = params.documentId ?? (result as { documentId?: string } | null)?.documentId;
		if (!documentId || syncing.has(documentId)) return result;

		// The save itself has succeeded: a failure from here on is logged, not reported as a failed
		// save (the editor would retry a save that already went through).
		syncing.add(documentId);
		try {
			if (action === "publish") {
				if (isDefault) await publishWithDefault(strapi, h, uid, documentId);
			} else if (!isDefault) {
				if (copyRelationsAfter) await copyRelations(strapi, h, uid, documentId, locale);
			} else {
				await followDefault(strapi, h, uid, documentId, params, textBefore);
				if (params.status === "published") await publishWithDefault(strapi, h, uid, documentId);
			}
		} catch (error) {
			strapi.log.warn(`[locale-sync] ${uid} ${documentId}: ${String(error)}`);
		} finally {
			syncing.delete(documentId);
		}
		return result;
	});
}

/**
 * After the default locale is saved: its shared fields go to the other locales' drafts, missing
 * locales are created as copies, and untranslated copies take its new text.
 */
async function followDefault(
	strapi: Core.Strapi,
	h: Helpers,
	uid: string,
	documentId: string,
	params: Params,
	textBefore: string | null,
) {
	const rows = await h.rows(documentId);
	const others = SITE_LOCALES.filter((other) => other !== DEFAULT_LOCALE);
	const exists = (code: string) => rows.some((row) => row.locale === code);

	const touched = h.shared.filter((field) => params.data && field in params.data);
	const sharedData = touched.length > 0 ? await h.data(documentId, DEFAULT_LOCALE, touched) : null;
	const textNow = await h.text(documentId, DEFAULT_LOCALE);

	// Each locale on its own: one that fails (e.g. a related entry missing there) is logged and
	// the others still follow.
	for (const other of others) {
		try {
			if (!exists(other)) {
				await createCopy(strapi, h, uid, documentId, other);
				continue;
			}
			if (sharedData) await h.writeDraft(documentId, other, sharedData);
			if (
				textBefore !== null &&
				textNow !== textBefore &&
				(await h.text(documentId, other)) === textBefore
			) {
				await h.writeDraft(
					documentId,
					other,
					await h.data(documentId, DEFAULT_LOCALE, h.localized),
				);
			}
		} catch (error) {
			strapi.log.warn(`[locale-sync] ${uid} ${documentId}: ${other} not synced: ${String(error)}`);
		}
	}
}

/**
 * After the default locale is published: publishes each other locale that has no published
 * version yet, or is still an untranslated copy (creating it first if it's missing).
 */
async function publishWithDefault(
	strapi: Core.Strapi,
	h: Helpers,
	uid: string,
	documentId: string,
) {
	const rows = await h.rows(documentId);
	const text = await h.text(documentId, DEFAULT_LOCALE);
	for (const locale of SITE_LOCALES.filter((code) => code !== DEFAULT_LOCALE)) {
		const own = rows.filter((row) => row.locale === locale);
		if (own.length === 0) await createCopy(strapi, h, uid, documentId, locale);
		const published = own.some((row) => row.publishedAt !== null);
		if (!published || (await h.text(documentId, locale)) === text) {
			await h.publish(documentId, locale);
			strapi.log.info(
				`[locale-sync] ${uid} ${documentId}: published ${locale} with ${DEFAULT_LOCALE}`,
			);
		}
	}
}

/** Content types copied first, because others relate to them. */
const BACKFILL_FIRST = ["api::tag.tag", "api::category.category"];

/**
 * Brings existing content in line on startup: every document of the default locale gets its
 * missing locales, copied from its draft. A copy is published when the default locale is published
 * without pending draft changes (which would otherwise go live in the copy); else it waits for
 * the next publish of the default locale. Copies are made first and their relations set
 * afterwards, so relations between copies (e.g. a category's parent) resolve. A document that
 * fails is logged and skipped, so it never stops the CMS from starting.
 */
export async function backfillLocales(strapi: Core.Strapi) {
	const uids = Object.keys(strapi.contentTypes)
		.filter((uid) => isLocalizedType(strapi, uid))
		.sort((a, b) => rank(a) - rank(b)) as UID.ContentType[];

	const created: { uid: UID.ContentType; documentId: string; locale: string; publish: boolean }[] =
		[];
	for (const uid of uids) {
		const h = helpers(strapi, uid);
		const rows = (await strapi.db.query(uid).findMany({
			select: ["documentId", "locale", "publishedAt"],
		})) as Row[];
		const byDocument = Map.groupBy(rows, (row) => row.documentId);
		for (const [documentId, docRows] of byDocument) {
			const base = docRows.filter((row) => row.locale === DEFAULT_LOCALE);
			if (base.length === 0) continue;
			const missing = SITE_LOCALES.filter(
				(code) => code !== DEFAULT_LOCALE && !docRows.some((row) => row.locale === code),
			);
			if (missing.length === 0) continue;
			syncing.add(documentId);
			try {
				const publish =
					base.some((row) => row.publishedAt !== null) &&
					(await h.text(documentId, DEFAULT_LOCALE, "draft")) ===
						(await h.text(documentId, DEFAULT_LOCALE, "published"));
				for (const locale of missing) {
					await copyWithoutRelations(strapi, h, uid, documentId, locale);
					created.push({ uid, documentId, locale, publish });
				}
			} catch (error) {
				strapi.log.warn(`[locale-sync] ${uid} ${documentId}: backfill failed: ${String(error)}`);
			} finally {
				syncing.delete(documentId);
			}
		}
	}

	for (const { uid, documentId, locale, publish } of created) {
		const h = helpers(strapi, uid);
		syncing.add(documentId);
		try {
			await copyRelations(strapi, h, uid, documentId, locale);
			if (publish) await h.publish(documentId, locale);
			strapi.log.info(
				`[locale-sync] ${uid} ${documentId}: created ${locale} from ${DEFAULT_LOCALE}${publish ? " (published)" : ""}`,
			);
		} catch (error) {
			strapi.log.warn(
				`[locale-sync] ${uid} ${documentId}: backfill of ${locale} failed: ${String(error)}`,
			);
		} finally {
			syncing.delete(documentId);
		}
	}
}

function rank(uid: string): number {
	const index = BACKFILL_FIRST.indexOf(uid);
	return index === -1 ? BACKFILL_FIRST.length : index;
}

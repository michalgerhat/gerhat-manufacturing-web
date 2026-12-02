/**
 * Integration check for src/locale-sync.ts against the local dev database (needs seeded data):
 * - changes a design's relations in "en" only and asserts the "cs" draft follows, then restores
 *   the original values;
 * - creates a throwaway design in "en" and walks it through the locale lifecycle: the cs copy,
 *   cs following en while untranslated, publishing together, cs independent once translated,
 *   and the slug staying shared. Deletes it afterwards.
 * Exits non-zero on failure.
 *
 * Usage: pnpm --filter @gerhat/cms check:locale-sync
 */
const { compileStrapi, createStrapi } = require("@strapi/strapi");

const UID = "api::design.design";
const SLUG = "standard-design-4";

const slugs = (value) =>
	(Array.isArray(value) ? value : value ? [value] : []).map((e) => e.slug).sort();

async function main() {
	if (process.env.NODE_ENV === "production") throw new Error("Refusing to run in production");
	const app = await createStrapi(await compileStrapi()).load();
	app.log.level = "error";
	const docs = app.documents(UID);
	const populate = {
		categories: { fields: ["slug"] },
		primaryCategory: { fields: ["slug"] },
		tags: { fields: ["slug"] },
	};
	let failed = false;
	try {
		const [design] = await docs.findMany({ locale: "en", filters: { slug: SLUG }, populate });
		if (!design) throw new Error(`Seeded design "${SLUG}" not found; run the seed first`);
		const { documentId } = design;
		const original = {
			categories: { set: design.categories.map((c) => c.documentId) },
			primaryCategory: { set: design.primaryCategory ? [design.primaryCategory.documentId] : [] },
			tags: { set: design.tags.map((t) => t.documentId) },
		};

		const categories = await app
			.documents("api::category.category")
			.findMany({ locale: "en", fields: ["slug"] });
		const tags = await app.documents("api::tag.tag").findMany({ locale: "en", fields: ["slug"] });
		const pick = (list, slug) => list.find((e) => e.slug === slug).documentId;
		const expected = {
			categories: ["category-a1", "category-c"],
			primaryCategory: ["category-c"],
			tags: ["tag-3"],
		};

		const before = await docs.findOne({ documentId, locale: "cs", status: "published", populate });
		const publishedBefore = Object.fromEntries(
			Object.keys(expected).map((field) => [field, slugs(before[field])]),
		);

		await docs.update({
			documentId,
			locale: "en",
			data: {
				categories: expected.categories.map((s) => pick(categories, s)),
				primaryCategory: pick(categories, "category-c"),
				tags: expected.tags.map((s) => pick(tags, s)),
			},
		});

		const cs = await docs.findOne({ documentId, locale: "cs", status: "draft", populate });
		for (const field of Object.keys(expected)) {
			const actual = slugs(cs[field]);
			const ok = JSON.stringify(actual) === JSON.stringify(expected[field]);
			console.log(`${ok ? "ok  " : "FAIL"} cs draft ${field}: ${actual.join(", ") || "(none)"}`);
			if (!ok) failed = true;
		}

		// The sync only writes drafts: the cs published version must be untouched until cs is published.
		const csPublished = await docs.findOne({
			documentId,
			locale: "cs",
			status: "published",
			populate,
		});
		for (const field of Object.keys(expected)) {
			const ok =
				JSON.stringify(slugs(csPublished[field])) === JSON.stringify(publishedBefore[field]);
			console.log(`${ok ? "ok  " : "FAIL"} cs published ${field} unchanged`);
			if (!ok) failed = true;
		}

		await docs.update({ documentId, locale: "en", data: original });

		if (!(await checkLifecycle(app, categories))) failed = true;
	} finally {
		await app.destroy();
	}
	if (failed) process.exit(1);
}

function check(ok, message) {
	console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
	return ok;
}

/** A new design through its locale lifecycle. Returns whether every step passed. */
async function checkLifecycle(app, categories) {
	const docs = app.documents(UID);
	const [cover] = await app.db.query("plugin::upload.file").findMany({ limit: 1 });
	if (!cover) throw new Error("No uploaded file to use as a cover; run the seed first");
	const category = categories.find((e) => e.slug === "category-a1").documentId;
	const read = (locale, status = "draft") =>
		docs.findOne({
			documentId,
			locale,
			status,
			populate: { categories: { fields: ["slug"] }, specs: true },
		});
	let ok = true;

	const created = await docs.create({
		locale: "en",
		data: {
			title: "Locale check EN 1",
			slug: "locale-sync-check",
			cover: cover.id,
			categories: [category],
			specs: [{ label: "Size", value: "1 cm" }],
		},
	});
	const { documentId } = created;
	try {
		let cs = await read("cs");
		ok &= check(cs?.title === "Locale check EN 1", "en create: cs draft created with en text");
		ok &= check(cs?.slug === "locale-sync-check", "en create: cs slug copied");
		ok &= check(slugs(cs?.categories).join() === "category-a1", "en create: cs categories copied");
		ok &= check(cs?.specs?.[0]?.value === "1 cm", "en create: cs components copied");

		await docs.update({ documentId, locale: "en", data: { title: "Locale check EN 2" } });
		cs = await read("cs");
		ok &= check(cs.title === "Locale check EN 2", "en update: untranslated cs follows en");

		await docs.publish({ documentId, locale: "en" });
		cs = await read("cs", "published");
		ok &= check(cs?.title === "Locale check EN 2", "en publish: cs published with it");

		await docs.update({ documentId, locale: "cs", data: { title: "Locale check CS" } });
		await docs.update({ documentId, locale: "en", data: { title: "Locale check EN 3" } });
		cs = await read("cs");
		ok &= check(cs.title === "Locale check CS", "en update: translated cs keeps its text");

		await docs.publish({ documentId, locale: "en" });
		cs = await read("cs", "published");
		ok &= check(cs.title === "Locale check EN 2", "en publish: translated cs is not republished");

		await docs.update({ documentId, locale: "en", data: { slug: "locale-sync-check-2" } });
		cs = await read("cs");
		ok &= check(cs.slug === "locale-sync-check-2", "en slug change: cs slug follows");

		await docs.update({ documentId, locale: "cs", data: { slug: "cs-only-slug", categories: [] } });
		cs = await read("cs");
		const en = await read("en");
		ok &= check(en.slug === "locale-sync-check-2", "cs save: en slug untouched");
		ok &= check(cs.slug === "locale-sync-check-2", "cs save: cs keeps the shared slug");
		ok &= check(
			slugs(cs.categories).join() === "category-a1",
			"cs save: cs keeps shared categories",
		);
	} finally {
		await docs.delete({ documentId, locale: "*" });
	}
	return Boolean(ok);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});

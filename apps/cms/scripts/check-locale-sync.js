/**
 * Integration check for src/locale-sync.ts against the local dev database (needs seeded data):
 * changes a project's relations in "en" only and asserts the "cs" draft follows. Restores the
 * original values afterwards. Exits non-zero on failure.
 *
 * Usage: pnpm --filter @gerhat/cms check:locale-sync
 */
const { compileStrapi, createStrapi } = require("@strapi/strapi");

const UID = "api::project.project";
const SLUG = "standard-project-4";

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
		const [project] = await docs.findMany({ locale: "en", filters: { slug: SLUG }, populate });
		if (!project) throw new Error(`Seeded project "${SLUG}" not found; run the seed first`);
		const { documentId } = project;
		const original = {
			categories: { set: project.categories.map((c) => c.documentId) },
			primaryCategory: { set: project.primaryCategory ? [project.primaryCategory.documentId] : [] },
			tags: { set: project.tags.map((t) => t.documentId) },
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
	} finally {
		await app.destroy();
	}
	if (failed) process.exit(1);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});

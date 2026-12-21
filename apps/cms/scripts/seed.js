/**
 * Seeds the local development database with STRUCTURAL PLACEHOLDERS only:
 * neutral grey images and text marked [en]/[cs]. Real content is entered by the owner in the admin.
 *
 * Usage: pnpm --filter @gerhat/cms seed            (skips if catalog data already exists)
 *        pnpm --filter @gerhat/cms seed -- --force (deletes catalog data first; local dev only!)
 *        pnpm --filter @gerhat/cms seed -- --bulk  (only adds the bulk set below to an existing
 *                                                   database, keeping everything else)
 *
 * The bulk set is "Category D with a longer name" with 30 numbered items, enough for several
 * listing pages. It mirrors the web app's test fixtures (apps/web/src/mocks/fixtures.ts).
 *
 * Also creates a read-only API token "web (local dev)" and writes it to apps/web/.env
 * (STRAPI_URL + STRAPI_API_TOKEN) when that file doesn't define them yet.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { compileStrapi, createStrapi } = require("@strapi/strapi");
const sharp = require("sharp");

const FORCE = process.argv.includes("--force");
const BULK = process.argv.includes("--bulk");
const BULK_ITEMS = 30;
const LOCALES = ["en", "cs"];
const WEB_ENV = path.join(__dirname, "../../web/.env");
const STRAPI_URL = `http://localhost:${process.env.PORT ?? 1338}`;

/** "[cs] Text" style placeholder, so it's obvious which locale is shown. */
const t = (locale, text) => `[${locale}] ${text}`;
const markdown = (locale) =>
	[
		`## ${t(locale, "Heading")}`,
		"",
		t(locale, "Placeholder paragraph with **bold**, *italic* and a [link](https://example.com)."),
		"",
		"- One",
		"- Two",
		"- Three",
	].join("\n");

async function main() {
	if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");

	const app = await createStrapi(await compileStrapi()).load();
	app.log.level = "error";
	try {
		const existing = await app.documents("api::design.design").count({});
		if (BULK) {
			await seedBulk(app, await placeholderImageId(app, "cover", 1200, 900));
		} else if (existing > 0 && !FORCE) {
			console.log(`Catalog already has ${existing} design(s); skipping. Use --force to reseed.`);
		} else {
			if (FORCE) await wipe(app);
			await seed(app);
		}
		await ensureApiToken(app);
	} finally {
		await app.destroy();
	}
}

async function wipe(app) {
	for (const uid of [
		"api::design.design",
		"api::category.category",
		"api::tag.tag",
		"api::home.home",
		"api::about.about",
		"api::global.global",
	]) {
		await app.db.query(uid).deleteMany({});
	}
	const placeholders = await app.db.query("plugin::upload.file").findMany({
		where: { name: { $startsWith: "placeholder-" } },
	});
	for (const file of placeholders) await app.plugin("upload").service("upload").remove(file);
	console.log("Wiped catalog data and placeholder media.");
}

/** Uploads a neutral grey placeholder image labelled with its size. Returns the file id. */
async function placeholderImage(app, name, width, height) {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
		<rect width="100%" height="100%" fill="#e5e5e5"/>
		<text x="50%" y="50%" font-family="sans-serif" font-size="${Math.round(width / 16)}"
			fill="#737373" text-anchor="middle" dominant-baseline="middle">${width} × ${height}</text>
	</svg>`;
	const filepath = path.join(os.tmpdir(), `placeholder-${name}.png`);
	await sharp(Buffer.from(svg)).png().toFile(filepath);
	const [file] = await app
		.plugin("upload")
		.service("upload")
		.upload({
			data: {
				fileInfo: { name: `placeholder-${name}.png`, alternativeText: `Placeholder ${name}` },
			},
			files: {
				filepath,
				originalFilename: `placeholder-${name}.png`,
				mimetype: "image/png",
				size: fs.statSync(filepath).size,
			},
		});
	return file.id;
}

/** An already uploaded placeholder image, or a new upload. Returns the file id. */
async function placeholderImageId(app, name, width, height) {
	const existing = await app.db
		.query("plugin::upload.file")
		.findOne({ where: { name: `placeholder-${name}.png` } });
	return existing?.id ?? placeholderImage(app, name, width, height);
}

/**
 * Category D with numbered items, for pagination and numeric sorting ("Item 2" before
 * "Item 10"). Skips if the category already exists.
 */
async function seedBulk(app, cover) {
	const existing = await app
		.documents("api::category.category")
		.findFirst({ locale: LOCALES[0], filters: { slug: "category-d" } });
	if (existing) {
		console.log("Category D already exists; skipping the bulk set.");
		return;
	}
	const categoryD = await createLocalized(
		app,
		"api::category.category",
		{ slug: "category-d", order: 4, showInMenu: true, cover },
		(locale) => ({ name: t(locale, "Category D with a longer name") }),
	);
	for (let n = 1; n <= BULK_ITEMS; n++) {
		await createLocalized(
			app,
			"api::design.design",
			{
				kind: "standard",
				slug: `item-${n}`,
				cover,
				categories: [categoryD],
				primaryCategory: categoryD,
			},
			(locale) => ({ title: t(locale, `Item ${n}`), excerpt: t(locale, "Placeholder excerpt.") }),
		);
	}
	console.log(`Seeded Category D with ${BULK_ITEMS} items.`);
}

/**
 * Creates a document in the default locale, then the other locales, and publishes all.
 * `localized(locale)` returns the localized fields; `shared` holds non-localized fields.
 */
async function createLocalized(app, uid, shared, localized) {
	const documents = app.documents(uid);
	const [first, ...rest] = LOCALES;
	const created = await documents.create({
		locale: first,
		data: { ...shared, ...localized(first) },
		status: "published",
	});
	for (const locale of rest) {
		await documents.update({
			documentId: created.documentId,
			locale,
			data: { ...shared, ...localized(locale) },
			status: "published",
		});
	}
	return created.documentId;
}

async function seed(app) {
	const img = {
		cover: await placeholderImage(app, "cover", 1200, 900),
		wide: await placeholderImage(app, "wide", 1920, 1080),
		square: await placeholderImage(app, "square", 1000, 1000),
		tall: await placeholderImage(app, "tall", 900, 1200),
	};

	// Category tree: A (A1, A2 > A2a), B (B1), C (hidden from menu)
	const category = (key, { parent, order = 0, showInMenu = true } = {}) =>
		createLocalized(
			app,
			"api::category.category",
			{ slug: `category-${key.toLowerCase()}`, parent, order, showInMenu, cover: img.cover },
			(locale) => ({
				name: t(locale, `Category ${key}`),
				description: markdown(locale),
			}),
		);
	const cat = {};
	cat.A = await category("A", { order: 1 });
	cat.B = await category("B", { order: 2 });
	cat.C = await category("C", { order: 3, showInMenu: false });
	cat.A1 = await category("A1", { parent: cat.A, order: 1 });
	cat.A2 = await category("A2", { parent: cat.A, order: 2 });
	cat.A2a = await category("A2a", { parent: cat.A2, order: 1 });
	cat.B1 = await category("B1", { parent: cat.B, order: 1 });

	const tag = {};
	for (const key of ["1", "2", "3"]) {
		tag[key] = await createLocalized(app, "api::tag.tag", { slug: `tag-${key}` }, (locale) => ({
			name: t(locale, `Tag ${key}`),
		}));
	}

	const storeLinks = [
		{ platform: "own-store", url: "https://example.com/store/item", price: 99, currency: "CZK" },
		{ platform: "printables", url: "https://example.com/printables/item" },
	];
	const specs = (locale) => [
		{ label: t(locale, "Material"), value: "PLA" },
		{ label: t(locale, "Print time"), value: "4 h" },
	];

	// Standard designs: varied sortIndex (incl. empty), one item in two branches of the tree.
	const standard = [
		{ n: 1, cats: [cat.A1], primary: cat.A1, sortIndex: 2, tags: [tag["1"]] },
		{ n: 2, cats: [cat.A1, cat.B1], primary: cat.A1, sortIndex: 1, tags: [tag["1"], tag["2"]] },
		{ n: 3, cats: [cat.A2a], primary: cat.A2a, sortIndex: 3, tags: [tag["3"]] },
		{ n: 4, cats: [cat.A2], primary: cat.A2, sortIndex: null, tags: [] },
		{ n: 5, cats: [cat.B1], primary: cat.B1, sortIndex: 5, tags: [tag["2"]] },
		{ n: 6, cats: [cat.B], primary: cat.B, sortIndex: 10, tags: [] },
	];
	const designs = [];
	for (const p of standard) {
		designs.push(
			await createLocalized(
				app,
				"api::design.design",
				{
					kind: "standard",
					slug: `standard-design-${p.n}`,
					cover: img.cover,
					gallery: [img.wide, img.square, img.tall],
					categories: p.cats,
					primaryCategory: p.primary,
					sortIndex: p.sortIndex,
					tags: p.tags,
					storeLinks,
				},
				(locale) => ({
					title: t(locale, `Standard design ${p.n}`),
					excerpt: t(locale, "Placeholder excerpt."),
					description: markdown(locale),
					specs: specs(locale),
				}),
			),
		);
	}

	// One halo design that uses every block type.
	const blocks = (locale) => [
		{
			__component: "blocks.hero",
			heading: t(locale, "Hero heading"),
			text: t(locale, "Hero text."),
			media: img.wide,
		},
		{ __component: "blocks.rich-text", body: markdown(locale) },
		{
			__component: "blocks.media-text",
			heading: t(locale, "Media + text"),
			body: markdown(locale),
			media: [img.square],
			mediaPosition: "right",
		},
		{ __component: "blocks.image", image: img.wide, fullWidth: true, anchor: "image" },
		// The blocks after a Tab, up to the next one, are that tab's.
		{ __component: "blocks.tab", label: t(locale, "Features"), anchor: "features" },
		{
			__component: "blocks.gallery",
			heading: t(locale, "Gallery"),
			items: [img.wide, img.square, img.tall],
			layout: "row",
		},
		{
			__component: "blocks.video",
			heading: t(locale, "Video"),
			embedUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
			poster: img.wide,
		},
		{
			__component: "blocks.feature-grid",
			heading: t(locale, "Features"),
			// Icons are uploads (often SVG); the placeholders have none.
			items: [0, 1, 2].map((i) => ({
				title: t(locale, `Feature ${i + 1}`),
				text: t(locale, "Feature text."),
			})),
		},
		{ __component: "blocks.tab", label: t(locale, "Specs"), anchor: "specs" },
		{ __component: "blocks.specs", heading: t(locale, "Specs"), items: specs(locale) },
		{ __component: "blocks.tab", label: t(locale, "Build guide"), anchor: "build-guide" },
		{
			__component: "blocks.steps",
			heading: t(locale, "Steps"),
			items: [1, 2, 3].map((i) => ({
				title: t(locale, `Step ${i}`),
				body: t(locale, "Step text."),
				// The first step's files are a carousel.
				media: i === 1 ? [img.square, img.wide] : [img.square],
			})),
		},
		{ __component: "blocks.tab", label: t(locale, "About") },
		{
			__component: "blocks.large-heading",
			above: "“",
			heading: t(locale, "Quote text."),
			below: "Author",
		},
		{ __component: "blocks.store-cta", heading: t(locale, "Get it"), text: t(locale, "CTA text.") },
	];
	designs.push(
		await createLocalized(
			app,
			"api::design.design",
			{
				kind: "halo",
				slug: "halo-design",
				cover: img.wide,
				gallery: [img.wide, img.square],
				categories: [cat.A, cat.B1],
				primaryCategory: cat.A,
				sortIndex: 0,
				tags: [tag["1"], tag["3"]],
				storeLinks,
			},
			(locale) => ({
				title: t(locale, "Halo design"),
				excerpt: t(locale, "Placeholder excerpt."),
				description: markdown(locale),
				specs: specs(locale),
				body: blocks(locale),
			}),
		),
	);

	await createLocalized(
		app,
		"api::global.global",
		{
			siteName: "Gerhat Manufacturing",
			socials: [{ platform: "Instagram", url: "https://example.com/instagram" }],
		},
		(locale) => ({
			tagline: t(locale, "Tagline"),
			contact: { email: "hello@example.com", address: t(locale, "Street 1") },
		}),
	);
	await createLocalized(
		app,
		"api::home.home",
		{ featuredCategories: [cat.A, cat.B] },
		(locale) => ({
			hero: {
				heading: t(locale, "Home hero heading"),
				text: t(locale, "Home hero text."),
				media: img.wide,
			},
			// Design lanes are localized with the blocks: each locale picks its own designs.
			blocks: [
				{
					__component: "blocks.design-lane",
					heading: t(locale, "Featured designs"),
					designs: [designs.at(-1), ...designs.slice(0, 5)],
				},
				{
					__component: "blocks.design-lane",
					heading: t(locale, "New designs"),
					designs: designs.slice(3, 6),
				},
				{
					__component: "blocks.rich-design-lane",
					heading: t(locale, "Rich lane heading"),
					text: t(locale, "Rich lane text."),
					media: img.wide,
					designs: designs.slice(0, 6),
					ctaLabel: t(locale, "Rich lane action"),
					ctaUrl: `/${locale}/category/category-a`,
				},
				{ __component: "blocks.rich-text", body: markdown(locale) },
			],
		}),
	);
	await createLocalized(app, "api::about.about", {}, (locale) => ({
		title: t(locale, "About"),
		blocks: blocks(locale).slice(0, 3),
	}));

	await seedBulk(app, img.cover);

	console.log(
		`Seeded ${Object.keys(cat).length} categories, ${Object.keys(tag).length} tags, ${designs.length} designs, global, home and about in ${LOCALES.join(" + ")}.`,
	);
}

async function ensureApiToken(app) {
	const name = "web (local dev)";
	const tokens = app.service("admin::api-token");
	const existing = await tokens.getByName(name);
	const webEnv = fs.existsSync(WEB_ENV) ? fs.readFileSync(WEB_ENV, "utf8") : "";
	const hasToken = /^STRAPI_API_TOKEN=/m.test(webEnv);
	const hasUrl = /^STRAPI_URL=/m.test(webEnv);
	if (existing && hasToken) {
		if (!hasUrl) {
			fs.writeFileSync(WEB_ENV, `${webEnv.trimEnd()}\nSTRAPI_URL=${STRAPI_URL}\n`);
			console.log("Added the missing STRAPI_URL to apps/web/.env.");
		} else {
			console.log(`API token "${name}" exists and apps/web/.env has it.`);
		}
		return;
	}
	if (existing) await tokens.revoke(existing.id);
	const { accessKey } = await tokens.create({
		name,
		description: "Read-only token for the web app on localhost",
		type: "read-only",
		lifespan: null,
	});
	const lines = webEnv.split(/\r?\n/).filter((l) => l && !/^STRAPI_(URL|API_TOKEN)=/.test(l));
	lines.push(`STRAPI_URL=${STRAPI_URL}`, `STRAPI_API_TOKEN=${accessKey}`);
	fs.writeFileSync(WEB_ENV, `${lines.join("\n")}\n`);
	console.log(`Created read-only API token "${name}" and wrote it to apps/web/.env.`);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});

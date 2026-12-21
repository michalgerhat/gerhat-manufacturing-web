/**
 * Generates TypeScript types for Strapi REST (v5, flat format) responses from the CMS schema files.
 *
 *   node scripts/generate.ts          writes src/cms.gen.ts
 *   node scripts/generate.ts --check  exits 1 if src/cms.gen.ts is out of date (used in CI)
 *
 * Rules: required fields are non-null; optional ones are `T | null`. Media, relations, components
 * and dynamic zones are only present when populated, so they are optional properties (`?`).
 */
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

type Attribute = {
	type: string;
	required?: boolean;
	enum?: string[];
	multiple?: boolean;
	relation?: string;
	target?: string;
	component?: string;
	repeatable?: boolean;
	components?: string[];
	customField?: string;
};
type Schema = {
	kind?: "collectionType" | "singleType";
	info: { singularName?: string; pluralName?: string; displayName: string; description?: string };
	attributes: Record<string, Attribute>;
};

const here = dirname(fileURLToPath(import.meta.url));
const cmsSrc = join(here, "../../../apps/cms/src");
const outFile = join(here, "../src/cms.gen.ts");

/** "blocks.store-cta" → "BlocksStoreCta", "api::design.design" → "Design" */
export function typeName(id: string): string {
	const base = id.startsWith("api::") ? (id.split(".").pop() ?? id) : id;
	return base
		.split(/[.\-_/]/)
		.filter(Boolean)
		.map((part) => part[0]?.toUpperCase() + part.slice(1))
		.join("");
}

function listFiles(dir: string, match: (path: string) => boolean): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return listFiles(path, match);
		return match(path) ? [path] : [];
	});
}

const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Schema;

function fieldType(attr: Attribute): { type: string; optional: boolean } {
	const nullable = (type: string) => (attr.required ? type : `${type} | null`);
	switch (attr.type) {
		case "string":
		case "text":
		case "richtext":
		case "email":
		case "uid":
		case "password":
			return { type: nullable("string"), optional: false };
		case "enumeration":
			return {
				type: nullable((attr.enum ?? []).map((v) => JSON.stringify(v)).join(" | ")),
				optional: false,
			};
		case "integer":
		case "biginteger":
		case "float":
		case "decimal":
			return { type: nullable("number"), optional: false };
		case "boolean":
			return { type: nullable("boolean"), optional: false };
		case "date":
		case "datetime":
		case "time":
			return { type: nullable("string"), optional: false };
		case "customField":
			// Custom fields store one of the types above; only those the CMS uses are known here.
			if (attr.customField === "plugin::color-picker.color") {
				return { type: nullable("string"), optional: false };
			}
			throw new Error(`Unsupported custom field "${attr.customField}"`);
		case "json":
		case "blocks":
			return { type: "unknown", optional: false };
		case "media":
			return { type: attr.multiple ? "Media[]" : "Media | null", optional: true };
		case "relation": {
			const target = typeName(attr.target ?? "");
			const many = attr.relation?.endsWith("ToMany");
			return { type: many ? `${target}[]` : `${target} | null`, optional: true };
		}
		case "component": {
			const component = typeName(attr.component ?? "");
			return { type: attr.repeatable ? `${component}[]` : `${component} | null`, optional: true };
		}
		case "dynamiczone": {
			const members = (attr.components ?? []).map((c) => `DynamicZoneItem<"${c}", ${typeName(c)}>`);
			return { type: `(${members.join(" | ")})[]`, optional: true };
		}
		default:
			throw new Error(`Unsupported attribute type "${attr.type}"`);
	}
}

function renderFields(attributes: Record<string, Attribute>): string {
	return Object.entries(attributes)
		.map(([name, attr]) => {
			const { type, optional } = fieldType(attr);
			return `\t${name}${optional ? "?" : ""}: ${type};`;
		})
		.join("\n");
}

function doc(schema: Schema, source: string): string {
	const lines = [schema.info.displayName, schema.info.description, `Source: ${source}`].filter(
		Boolean,
	);
	return `/** ${lines.join(" · ")} */`;
}

export function generate(): string {
	const components = listFiles(join(cmsSrc, "components"), (p) => p.endsWith(".json"))
		.map((path) => {
			const rel = relative(join(cmsSrc, "components"), path).replaceAll("\\", "/");
			return { id: rel.replace(/\.json$/, "").replace("/", "."), path: rel, schema: read(path) };
		})
		.sort((a, b) => a.id.localeCompare(b.id));

	const contentTypes = listFiles(join(cmsSrc, "api"), (p) => p.endsWith("schema.json"))
		.map((path) => {
			const schema = read(path);
			const name = schema.info.singularName ?? "";
			return {
				uid: `api::${name}.${name}`,
				path: relative(cmsSrc, path).replaceAll("\\", "/"),
				schema,
			};
		})
		.sort((a, b) => a.uid.localeCompare(b.uid));

	const out: string[] = [
		"// Generated by packages/cms-types/scripts/generate.ts from apps/cms/src. Do not edit.",
		"// Regenerate with: pnpm --filter @gerhat/cms-types generate",
		"",
		'import type { DocumentMeta, DynamicZoneItem, Media } from "./base.ts";',
		"",
	];

	for (const { id, path, schema } of components) {
		out.push(
			doc(schema, `components/${path}`),
			`export interface ${typeName(id)} {`,
			"\tid: number;",
			renderFields(schema.attributes),
			"}",
			"",
		);
	}

	for (const { uid, path, schema } of contentTypes) {
		out.push(
			doc(schema, path),
			`export interface ${typeName(uid)} extends DocumentMeta {`,
			renderFields(schema.attributes),
			"}",
			"",
		);
	}

	out.push(
		"/** REST endpoint path for each content type, e.g. `/api/designs` or `/api/home`. */",
		"export const endpoints = {",
		...contentTypes.map(({ schema }) => {
			const key = schema.kind === "singleType" ? schema.info.singularName : schema.info.pluralName;
			return `\t${JSON.stringify(key)}: ${JSON.stringify(schema.kind)},`;
		}),
		"} as const;",
		"",
		"export interface ContentTypes {",
		...contentTypes.map(({ uid }) => `\t${JSON.stringify(uid)}: ${typeName(uid)};`),
		"}",
		"",
	);

	return out.join("\n");
}

// Compare real paths so symlinks or drive-letter casing (Windows) don't hide the CLI entry point.
const isMain =
	process.argv[1] !== undefined &&
	realpathSync.native(process.argv[1]) === realpathSync.native(fileURLToPath(import.meta.url));
if (isMain) {
	const next = generate();
	if (process.argv.includes("--check")) {
		const current = readFileSync(outFile, "utf8");
		if (current !== next) {
			console.error(
				"packages/cms-types/src/cms.gen.ts is out of date. Run: pnpm --filter @gerhat/cms-types generate",
			);
			process.exit(1);
		}
		console.log("CMS types are up to date.");
	} else {
		writeFileSync(outFile, next);
		console.log(`Wrote ${relative(process.cwd(), outFile)}`);
	}
}

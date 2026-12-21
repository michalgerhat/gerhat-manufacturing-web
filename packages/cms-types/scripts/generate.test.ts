import { describe, expect, it } from "vitest";
import { generate, typeName } from "./generate.ts";

describe("typeName", () => {
	it("turns component and content-type ids into PascalCase names", () => {
		expect(typeName("blocks.store-cta")).toBe("BlocksStoreCta");
		expect(typeName("shared.seo")).toBe("SharedSeo");
		expect(typeName("api::design.design")).toBe("Design");
	});
});

describe("generate", () => {
	const output = generate();

	it("emits every content type and the halo block union", () => {
		for (const name of ["Design", "Category", "Tag", "Home", "About", "Global"]) {
			expect(output).toContain(`export interface ${name} extends DocumentMeta`);
		}
		expect(output).toContain('DynamicZoneItem<"blocks.hero", BlocksHero>');
	});

	it("marks required fields non-null and relations/media optional", () => {
		expect(output).toMatch(/\ttitle: string;/);
		expect(output).toMatch(/\texcerpt: string \| null;/);
		expect(output).toMatch(/\tcategories\?: Category\[\];/);
		expect(output).toMatch(/\tprimaryCategory\?: Category \| null;/);
		expect(output).toMatch(/\tcover\?: Media \| null;/);
		expect(output).toMatch(/\tkind: "standard" \| "halo";/);
	});

	it("types a colour picker as the string it stores", () => {
		expect(output).toMatch(/\taccentColor: string \| null;/);
	});
});

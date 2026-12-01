import { describe, expect, it } from "vitest";
import { toStrapiSearchParams } from "./strapi-query";

describe("toStrapiSearchParams", () => {
	it("serializes nested objects and arrays in bracket notation", () => {
		const params = toStrapiSearchParams({
			locale: "cs",
			fields: ["name", "slug"],
			populate: { parent: { fields: ["documentId"] } },
			filters: { slug: { $eq: "a b" } },
			pagination: { page: 2, pageSize: 100 },
			status: undefined,
		});
		expect(decodeURIComponent(params.toString())).toBe(
			[
				"locale=cs",
				"fields[0]=name",
				"fields[1]=slug",
				"populate[parent][fields][0]=documentId",
				"filters[slug][$eq]=a+b",
				"pagination[page]=2",
				"pagination[pageSize]=100",
			].join("&"),
		);
	});

	it("writes booleans as strings and skips null", () => {
		expect(toStrapiSearchParams({ a: true, b: null }).toString()).toBe("a=true");
	});
});

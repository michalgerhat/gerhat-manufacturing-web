import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Attributes, linksWithoutUrl } from "./store-links.ts";

const components: Record<string, Attributes> = {
	"blocks.store-cta": {
		heading: { type: "string" },
		links: { type: "component", component: "shared.store-link" },
	},
	"blocks.rich-text": { body: { type: "richtext" } },
	"shared.social-link": { platform: { type: "enumeration" }, url: { type: "string" } },
};
const design: Attributes = {
	title: { type: "string" },
	storeLinks: { type: "component", component: "shared.store-link" },
	social: { type: "component", component: "shared.social-link" },
	body: { type: "dynamiczone" },
};
const count = (data: Record<string, unknown>) =>
	linksWithoutUrl(design, data, (uid) => components[uid]);

describe("linksWithoutUrl", () => {
	it("lets a store link without a URL through only as Coming soon", () => {
		assert.equal(
			count({
				storeLinks: [
					{ platform: "coming-soon" },
					{ platform: "coming-soon", url: "" },
					{ platform: "printables", url: "https://www.printables.com/model/1" },
				],
			}),
			0,
		);
		assert.equal(
			count({
				storeLinks: [
					{ platform: "printables", url: "" },
					{ platform: "etsy", url: null },
					{ platform: "own-store", url: "  " },
					{ platform: "other" },
				],
			}),
			4,
		);
	});

	it("finds them in dynamic zone blocks too", () => {
		const body = [
			{ __component: "blocks.rich-text", body: "x" },
			{ __component: "blocks.store-cta", links: [{ platform: "makerworld", url: "" }] },
		];
		assert.equal(count({ body }), 1);
	});

	it("leaves other links and saves without store links alone", () => {
		assert.equal(count({ title: "x", social: { platform: "instagram", url: "" } }), 0);
		assert.equal(count({}), 0);
	});
});

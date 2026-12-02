import { describe, expect, it } from "vitest";
import {
	buildSearchIndex,
	foldText,
	isSearchable,
	MAX_QUERY_LENGTH,
	markdownToText,
	normalizeQuery,
	type SearchDocument,
	searchIds,
} from "./search";

const doc = (id: string, fields: Partial<SearchDocument>): SearchDocument => ({
	id,
	title: "",
	excerpt: "",
	categories: "",
	tags: "",
	description: "",
	...fields,
});

const index = buildSearchIndex([
	doc("screw", { title: "Šroubovací víčko", excerpt: "Víčko na sklenici." }),
	doc("box", { title: "Krabička", description: "Drží šrouby a matky pohromadě." }),
	doc("organizer", {
		title: "Drawer organizer",
		categories: "Workshop Organizers",
		tags: "PLA",
	}),
	doc("hook", { title: "Wall hook", excerpt: "Holds a drawer organizer key.", tags: "PETG" }),
]);

describe("foldText", () => {
	it("lowercases and drops diacritics", () => {
		expect(foldText("Šroub ŘEZ Čepička ůž")).toBe("sroub rez cepicka uz");
	});
});

describe("normalizeQuery", () => {
	it("collapses whitespace and trims", () => {
		expect(normalizeQuery("  drawer \n  organizer ")).toBe("drawer organizer");
	});

	it("treats anything but a string as empty", () => {
		expect(normalizeQuery(undefined)).toBe("");
		expect(normalizeQuery(["a", "b"])).toBe("");
		expect(normalizeQuery(42)).toBe("");
	});

	it("cuts long queries", () => {
		expect(normalizeQuery("a".repeat(500))).toHaveLength(MAX_QUERY_LENGTH);
	});

	it("never cuts a character in half", () => {
		const query = normalizeQuery(`${"a".repeat(MAX_QUERY_LENGTH - 1)}🔩🔩`);
		expect([...query]).toHaveLength(MAX_QUERY_LENGTH);
		expect(query.endsWith("🔩")).toBe(true);
	});
});

describe("isSearchable", () => {
	it("needs at least two characters", () => {
		expect(isSearchable("")).toBe(false);
		expect(isSearchable("š")).toBe(false);
		expect(isSearchable("šr")).toBe(true);
	});
});

describe("markdownToText", () => {
	it("keeps the words and drops the markup", () => {
		expect(
			markdownToText(
				"## Heading\n\nSome **bold** and _em_ text with a [link](https://example.com).\n\n- One\n- Two\n\n![Alt text](/img.png) <b>html</b>",
			),
		).toBe("Heading Some bold and em text with a link. One Two Alt text html");
	});

	it("keeps text around a lone less-than sign", () => {
		expect(markdownToText("Fits holes < 5 mm. Prints in PLA -> PETG works too")).toBe(
			"Fits holes < 5 mm. Prints in PLA -> PETG works too",
		);
	});
});

describe("searchIds", () => {
	it("finds Czech words typed without diacritics", () => {
		expect(searchIds(index, "sroub")).toContain("screw");
		expect(searchIds(index, "vicko")).toEqual(["screw"]);
	});

	it("finds words typed with diacritics in text without them", () => {
		expect(searchIds(index, "Drawér")).toContain("organizer");
	});

	it("matches the start of a word while typing", () => {
		expect(searchIds(index, "orga")).toEqual(["organizer", "hook"]);
	});

	it("ranks a title match above a match in the text", () => {
		expect(searchIds(index, "drawer organizer")).toEqual(["organizer", "hook"]);
	});

	it("searches categories, tags and the description", () => {
		expect(searchIds(index, "workshop")).toEqual(["organizer"]);
		expect(searchIds(index, "petg")).toEqual(["hook"]);
		expect(searchIds(index, "matky")).toEqual(["box"]);
	});

	it("requires every word to match", () => {
		expect(searchIds(index, "wall organizer")).toEqual(["hook"]);
		expect(searchIds(index, "wall krabicka")).toEqual([]);
	});

	it("tolerates a typo in a longer word", () => {
		expect(searchIds(index, "organiser")).toContain("organizer");
	});

	it("returns nothing for a query that is too short", () => {
		expect(searchIds(index, " d ")).toEqual([]);
	});
});

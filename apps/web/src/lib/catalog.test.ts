import { describe, expect, it } from "vitest";
import {
	ancestorsOf,
	type CategoryNode,
	childrenOf,
	descendantIds,
	pageWindow,
	paginate,
	parsePage,
	parseSort,
	projectsIn,
	relatedTo,
	sortListing,
} from "./catalog";

const node = (documentId: string, parent: string | null = null, order: number | null = 0) => ({
	documentId,
	slug: documentId,
	order,
	parent: parent ? { documentId: parent } : null,
});

// A (A1, A2 > A2a), B (B1)
const tree: CategoryNode[] = [
	node("a"),
	node("b"),
	node("a2", "a", 2),
	node("a1", "a", 1),
	node("a2a", "a2"),
	node("b1", "b"),
];

describe("parseSort", () => {
	it("accepts the known orders and ignores anything else", () => {
		expect(parseSort("name-asc")).toBe("name-asc");
		expect(parseSort("name-desc")).toBe("name-desc");
		expect(parseSort("default")).toBeUndefined();
		expect(parseSort("")).toBeUndefined();
		expect(parseSort(undefined)).toBeUndefined();
		expect(parseSort(["name-asc"])).toBeUndefined();
	});
});

describe("parsePage", () => {
	it("accepts integers from 2 and treats page 1 and invalid values as the first page", () => {
		expect(parsePage(3)).toBe(3);
		expect(parsePage("4")).toBe(4);
		expect(parsePage(1)).toBeUndefined();
		expect(parsePage(0)).toBeUndefined();
		expect(parsePage(-2)).toBeUndefined();
		expect(parsePage(2.5)).toBeUndefined();
		expect(parsePage("2abc")).toBeUndefined();
		expect(parsePage("1e3")).toBeUndefined();
		expect(parsePage(Number.MAX_VALUE)).toBeUndefined();
		expect(parsePage(undefined)).toBeUndefined();
	});
});

describe("category tree", () => {
	it("collects a category and all its descendants", () => {
		expect(descendantIds(tree, "a")).toEqual(new Set(["a", "a1", "a2", "a2a"]));
		expect(descendantIds(tree, "a2")).toEqual(new Set(["a2", "a2a"]));
		expect(descendantIds(tree, "b1")).toEqual(new Set(["b1"]));
	});

	it("lists ancestors from the top level down", () => {
		expect(ancestorsOf(tree, "a2a").map((c) => c.documentId)).toEqual(["a", "a2"]);
		expect(ancestorsOf(tree, "a")).toEqual([]);
	});

	it("survives a cycle in the data", () => {
		const cyclic = [node("x", "y"), node("y", "x")];
		expect(descendantIds(cyclic, "x")).toEqual(new Set(["x", "y"]));
		expect(ancestorsOf(cyclic, "x").map((c) => c.documentId)).toEqual(["y"]);
	});

	it("orders direct children by order, missing order last", () => {
		const children = [node("c3", "p", null), node("c2", "p", 2), node("c1", "p", 1)];
		expect(childrenOf(children, "p").map((c) => c.documentId)).toEqual(["c1", "c2", "c3"]);
		expect(childrenOf(tree, "a").map((c) => c.documentId)).toEqual(["a1", "a2"]);
	});
});

describe("projectsIn", () => {
	it("lists an item in a parent and a child category once", () => {
		const projects = [
			{ documentId: "p1", categoryIds: ["a1"] },
			{ documentId: "p2", categoryIds: ["a1", "a2a"] },
			{ documentId: "p3", categoryIds: ["b1"] },
			{ documentId: "p2", categoryIds: ["a1", "a2a"] },
			{ documentId: "p4", categoryIds: [] },
		];
		expect(projectsIn(projects, descendantIds(tree, "a")).map((p) => p.documentId)).toEqual([
			"p1",
			"p2",
		]);
	});
});

const item = (title: string, sortIndex: number | null = null, slug = title) => ({
	title,
	sortIndex,
	slug,
});
const titles = (items: { title: string }[]) => items.map((i) => i.title);

describe("sortListing", () => {
	it("uses sortIndex by default, missing last, ties by title", () => {
		const items = [item("Delta"), item("Bravo", 2), item("Alpha", 2), item("Charlie", 1)];
		expect(titles(sortListing(items, undefined, "en"))).toEqual([
			"Charlie",
			"Alpha",
			"Bravo",
			"Delta",
		]);
	});

	it("sorts Czech names with Czech collation", () => {
		const items = ["Chata", "Hrad", "Čep", "Cep", "Dům", "Íkona", "Izba"].map((t) => item(t));
		expect(titles(sortListing(items, "name-asc", "cs"))).toEqual([
			"Cep",
			"Čep",
			"Dům",
			"Hrad",
			"Chata",
			"Íkona",
			"Izba",
		]);
	});

	it("has the Czech locale available (full ICU)", () => {
		expect(new Intl.Collator("cs").resolvedOptions().locale).toBe("cs");
	});

	it("sorts English case- and accent-insensitively, numbers numerically", () => {
		const items = ["b", "Éclair", "M10 bolt", "apple", "M3 bolt", "Banana"].map((t) => item(t));
		expect(titles(sortListing(items, "name-asc", "en"))).toEqual([
			"apple",
			"b",
			"Banana",
			"Éclair",
			"M3 bolt",
			"M10 bolt",
		]);
		expect(titles(sortListing(items, "name-desc", "en"))).toEqual([
			"M10 bolt",
			"M3 bolt",
			"Éclair",
			"Banana",
			"b",
			"apple",
		]);
	});

	it("breaks equal titles by slug so the order is stable", () => {
		const items = [item("Same", null, "z"), item("same", null, "a")];
		expect(sortListing(items, "name-asc", "en").map((i) => i.slug)).toEqual(["a", "z"]);
		expect(sortListing(items, "name-desc", "en").map((i) => i.slug)).toEqual(["z", "a"]);
	});

	it("does not mutate the input", () => {
		const items = [item("b"), item("a")];
		sortListing(items, "name-asc", "en");
		expect(titles(items)).toEqual(["b", "a"]);
	});
});

describe("paginate", () => {
	const items = Array.from({ length: 50 }, (_, i) => i);

	it("slices pages of the given size", () => {
		expect(paginate(items, 1, 24)).toMatchObject({ page: 1, pageCount: 3, total: 50 });
		expect(paginate(items, 3, 24)?.items).toEqual([48, 49]);
	});

	it("returns null past the last page", () => {
		expect(paginate(items, 4, 24)).toBeNull();
		expect(paginate(items, 0, 24)).toBeNull();
	});

	it("has one empty page for an empty listing", () => {
		expect(paginate([], 1)).toEqual({ items: [], page: 1, pageCount: 1, total: 0 });
		expect(paginate([], 2)).toBeNull();
	});
});

describe("pageWindow", () => {
	it("shows every page when there are few", () => {
		expect(pageWindow(1, 1)).toEqual([1]);
		expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
	});

	it("collapses distant pages into gaps", () => {
		expect(pageWindow(1, 10)).toEqual([1, 2, null, 10]);
		expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
		expect(pageWindow(10, 10)).toEqual([1, null, 9, 10]);
	});

	it("shows a single skipped page instead of a gap", () => {
		expect(pageWindow(4, 10)).toEqual([1, 2, 3, 4, 5, null, 10]);
	});
});

describe("relatedTo", () => {
	const item = (documentId: string, categoryIds: string[], primaryCategoryId: string | null) => ({
		documentId,
		categoryIds,
		primaryCategoryId,
	});
	const target = item("t", ["a", "b"], "a");

	it("ranks the same primary category first, then any shared category, keeping input order", () => {
		const items = [
			item("shares-b", ["b"], "b"),
			item("t", ["a", "b"], "a"),
			item("same-primary", ["a"], "a"),
			item("unrelated", ["c"], "c"),
			item("shares-a", ["c", "a"], "c"),
			item("same-primary-2", ["a"], "a"),
		];
		expect(relatedTo(items, target).map((related) => related.documentId)).toEqual([
			"same-primary",
			"same-primary-2",
			"shares-b",
			"shares-a",
		]);
	});

	it("stops at the limit", () => {
		const items = Array.from({ length: 6 }, (_, index) => item(`p${index}`, ["a"], "a"));
		expect(relatedTo(items, target, 4)).toHaveLength(4);
	});

	it("uses the categories alone when the target has no primary category", () => {
		const items = [item("x", ["b"], null), item("y", ["c"], null)];
		expect(relatedTo(items, item("t", ["b"], null)).map((r) => r.documentId)).toEqual(["x"]);
	});
});

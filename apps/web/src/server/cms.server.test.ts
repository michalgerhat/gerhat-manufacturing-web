import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cmsGetAll, cmsGetSingle, cmsMediaUrl } from "./cms.server";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
	vi.stubEnv("STRAPI_URL", "http://cms.test/");
	vi.stubEnv("STRAPI_API_TOKEN", "token");
});
afterEach(() => {
	server.resetHandlers();
	vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe("cmsGetAll", () => {
	it("fetches every page and sends the token and query", async () => {
		const seen: string[] = [];
		server.use(
			http.get("http://cms.test/api/things", ({ request }) => {
				const url = new URL(request.url);
				expect(request.headers.get("authorization")).toBe("Bearer token");
				expect(url.searchParams.get("locale")).toBe("cs");
				const page = Number(url.searchParams.get("pagination[page]"));
				seen.push(String(page));
				return HttpResponse.json({
					data: [{ n: page }],
					meta: { pagination: { page, pageSize: 100, pageCount: 3, total: 3 } },
				});
			}),
		);
		expect(await cmsGetAll("/things", { locale: "cs" })).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }]);
		expect(seen).toEqual(["1", "2", "3"]);
	});

	it("throws on server errors", async () => {
		server.use(
			http.get("http://cms.test/api/things", () => new HttpResponse(null, { status: 500 })),
		);
		await expect(cmsGetAll("/things")).rejects.toThrow("Strapi /things responded 500");
	});
});

describe("cmsGetSingle", () => {
	it("returns null for a single type with no published version", async () => {
		server.use(
			http.get("http://cms.test/api/global", () => new HttpResponse(null, { status: 404 })),
		);
		expect(await cmsGetSingle("/global")).toBeNull();
	});
});

describe("cmsMediaUrl", () => {
	it("prefixes relative upload URLs with the CMS origin", () => {
		expect(cmsMediaUrl("/uploads/a.png")).toBe("http://cms.test/uploads/a.png");
		expect(cmsMediaUrl("https://cdn.test/a.png")).toBe("https://cdn.test/a.png");
		expect(cmsMediaUrl("//cdn.test/a.png")).toBe("http://cdn.test/a.png");
	});

	it("uses the public CMS URL when the server reaches the CMS internally", () => {
		vi.stubEnv("STRAPI_URL", "http://cms:1337");
		vi.stubEnv("STRAPI_PUBLIC_URL", "https://cms.example.test/");
		expect(cmsMediaUrl("/uploads/a.png")).toBe("https://cms.example.test/uploads/a.png");
		expect(cmsMediaUrl("https://media.example.test/a.png")).toBe(
			"https://media.example.test/a.png",
		);
	});
});

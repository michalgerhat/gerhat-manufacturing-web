import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { HttpResponse, http } from "msw";
import { categories, global, projects } from "./fixtures.ts";

/** Token the mock Strapi accepts; any other request gets 401 like the real Public role. */
export const MOCK_TOKEN = "mock-read-only-token";

const unauthorized = () =>
	HttpResponse.json(
		{ data: null, error: { status: 401, name: "UnauthorizedError" } },
		{ status: 401 },
	);

const authorized = (request: Request) =>
	request.headers.get("authorization") === `Bearer ${MOCK_TOKEN}`;

const localeOf = (url: URL): Locale =>
	(url.searchParams.get("locale") as Locale | null) ?? DEFAULT_LOCALE;

/** A collection endpoint: the locale's fixtures, paginated like Strapi (fields are not trimmed). */
const collection = (path: string, fixtures: (locale: Locale) => unknown[]) =>
	http.get(`*/api/${path}`, ({ request }) => {
		if (!authorized(request)) return unauthorized();
		const url = new URL(request.url);
		const all = fixtures(localeOf(url));
		const page = Number(url.searchParams.get("pagination[page]") ?? 1);
		const pageSize = Number(url.searchParams.get("pagination[pageSize]") ?? 25);
		return HttpResponse.json({
			data: all.slice((page - 1) * pageSize, page * pageSize),
			meta: {
				pagination: {
					page,
					pageSize,
					pageCount: Math.max(1, Math.ceil(all.length / pageSize)),
					total: all.length,
				},
			},
		});
	});

/** MSW handlers that answer like Strapi's REST API from the fixtures, for any Strapi origin. */
export const handlers = [
	collection("categories", categories),
	collection("projects", projects),
	http.get("*/api/global", ({ request }) => {
		if (!authorized(request)) return unauthorized();
		return HttpResponse.json({ data: global(localeOf(new URL(request.url))), meta: {} });
	}),
];

import { DEFAULT_LOCALE, type Locale } from "@gerhat/cms-types";
import { HttpResponse, http } from "msw";
import { about, categories, global, home, projects, tags } from "./fixtures.ts";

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

/** One document of a collection by documentId; 404 without a published version in the locale. */
const document = (path: string, fixtures: (locale: Locale) => { documentId: string }[]) =>
	http.get(`*/api/${path}/:documentId`, ({ request, params }) => {
		if (!authorized(request)) return unauthorized();
		const found = fixtures(localeOf(new URL(request.url))).find(
			(item) => item.documentId === params.documentId,
		);
		if (!found) {
			return HttpResponse.json(
				{ data: null, error: { status: 404, name: "NotFoundError" } },
				{ status: 404 },
			);
		}
		return HttpResponse.json({ data: found, meta: {} });
	});

/** A single type in the request's locale (always published in the fixtures). */
const single = (path: string, fixture: (locale: Locale) => unknown) =>
	http.get(`*/api/${path}`, ({ request }) => {
		if (!authorized(request)) return unauthorized();
		return HttpResponse.json({ data: fixture(localeOf(new URL(request.url))), meta: {} });
	});

/** MSW handlers that answer like Strapi's REST API from the fixtures, for any Strapi origin. */
export const handlers = [
	collection("categories", categories),
	document("categories", categories),
	collection("projects", projects),
	document("projects", projects),
	collection("tags", tags),
	single("global", global),
	single("home", home),
	single("about", about),
];

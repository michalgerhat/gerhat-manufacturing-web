import { createFileRoute } from "@tanstack/react-router";
import { isAuthorized, revalidate } from "#/server/revalidate.server";

const NO_STORE = { "Cache-Control": "no-store" };

/** Called by the CMS after content changes; see `#/server/revalidate.server`. */
export const Route = createFileRoute("/api/revalidate")({
	server: {
		handlers: {
			POST: ({ request }) => {
				if (!isAuthorized(request.headers.get("authorization"))) {
					return new Response("Unauthorized", { status: 401, headers: NO_STORE });
				}
				revalidate();
				return new Response(null, { status: 202, headers: NO_STORE });
			},
		},
	},
});

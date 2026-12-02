import { createFileRoute } from "@tanstack/react-router";

/**
 * Liveness check for Docker and the deploy script: the server is up and answering. It doesn't
 * ask the CMS, so a CMS outage doesn't make Docker restart a web server that is fine.
 */
export const Route = createFileRoute("/healthz")({
	server: {
		handlers: {
			GET: () =>
				new Response("ok", {
					headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
				}),
		},
	},
});

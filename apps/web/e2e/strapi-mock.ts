/**
 * A fake Strapi for the e2e tests: a plain HTTP server that answers with the MSW handlers, so the
 * production build talks to it exactly as it talks to Strapi. Run with `node e2e/strapi-mock.ts`.
 */
import { createServer } from "node:http";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { getResponse } from "msw";
import { handlers } from "../src/mocks/handlers.ts";

const port = Number(process.env.PORT ?? 3101);

createServer(async (req, res) => {
	const request = new Request(new URL(req.url ?? "/", `http://localhost:${port}`), {
		method: req.method,
		headers: req.headers as Record<string, string>,
	});
	if (request.method === "GET" && new URL(request.url).pathname === "/_health") {
		res.writeHead(200).end("ok");
		return;
	}
	const response =
		(await getResponse(handlers, request)) ?? new Response("Not found", { status: 404 });
	res.writeHead(response.status, Object.fromEntries(response.headers));
	if (response.body) Readable.fromWeb(response.body as ReadableStream).pipe(res);
	else res.end();
}).listen(port, () => {
	console.log(`Mock Strapi on http://localhost:${port}`);
});

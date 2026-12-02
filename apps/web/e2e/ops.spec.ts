import { expect, test } from "@playwright/test";
import { E2E_REVALIDATE_SECRET } from "./env.ts";

// Endpoints for the production setup (infra/): the health check and the CMS webhook.

test("health check answers without caching", async ({ request }) => {
	const response = await request.get("/healthz");
	expect(response.status()).toBe(200);
	expect(await response.text()).toBe("ok");
	expect(response.headers()["cache-control"]).toBe("no-store");
});

test("revalidate refuses a call without the shared secret", async ({ request }) => {
	expect((await request.post("/api/revalidate")).status()).toBe(401);
	const wrong = await request.post("/api/revalidate", {
		headers: { Authorization: "Bearer not-the-secret" },
	});
	expect(wrong.status()).toBe(401);
});

test("revalidate accepts the CMS's call and the site keeps serving", async ({ request }) => {
	const response = await request.post("/api/revalidate", {
		headers: { Authorization: `Bearer ${E2E_REVALIDATE_SECRET}` },
	});
	expect(response.status()).toBe(202);
	expect((await request.get("/en")).status()).toBe(200);
});

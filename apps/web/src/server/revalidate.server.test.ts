import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cached } from "./cache.server";
import { isAuthorized, PURGE_DELAY_MS, purgeCloudflare, revalidate } from "./revalidate.server";

afterEach(() => {
	vi.unstubAllEnvs();
	vi.useRealTimers();
});

describe("isAuthorized", () => {
	beforeEach(() => vi.stubEnv("REVALIDATE_SECRET", "s3cret"));

	it("accepts the shared secret as a bearer token", () => {
		expect(isAuthorized("Bearer s3cret")).toBe(true);
	});

	it("rejects a missing, wrong or differently sized secret", () => {
		expect(isAuthorized(null)).toBe(false);
		expect(isAuthorized("s3cret")).toBe(false);
		expect(isAuthorized("Bearer s3cre")).toBe(false);
		expect(isAuthorized("Bearer s3cret!")).toBe(false);
		expect(isAuthorized("Bearer S3CRET")).toBe(false);
	});

	it("is off without a configured secret", () => {
		vi.stubEnv("REVALIDATE_SECRET", "");
		expect(isAuthorized("Bearer ")).toBe(false);
		expect(isAuthorized("Bearer undefined")).toBe(false);
	});
});

describe("purgeCloudflare", () => {
	it("does nothing without a zone and token", async () => {
		const fetchImpl = vi.fn<typeof fetch>();
		expect(await purgeCloudflare(fetchImpl)).toBe(false);
		expect(fetchImpl).not.toHaveBeenCalled();
	});

	it("purges everything in the zone", async () => {
		vi.stubEnv("CLOUDFLARE_ZONE_ID", "zone1");
		vi.stubEnv("CLOUDFLARE_API_TOKEN", "cf-token");
		const fetchImpl = vi.fn<typeof fetch>(async () => Response.json({ success: true }));
		expect(await purgeCloudflare(fetchImpl)).toBe(true);
		const [url, init] = fetchImpl.mock.calls[0] ?? [];
		expect(url).toBe("https://api.cloudflare.com/client/v4/zones/zone1/purge_cache");
		expect(init?.method).toBe("POST");
		expect(new Headers(init?.headers).get("authorization")).toBe("Bearer cf-token");
		expect(JSON.parse(String(init?.body))).toEqual({ purge_everything: true });
	});

	it("throws when Cloudflare refuses", async () => {
		vi.stubEnv("CLOUDFLARE_ZONE_ID", "zone1");
		vi.stubEnv("CLOUDFLARE_API_TOKEN", "cf-token");
		const fetchImpl = vi.fn<typeof fetch>(async () => new Response("denied", { status: 403 }));
		await expect(purgeCloudflare(fetchImpl)).rejects.toThrow("403: denied");
	});
});

describe("revalidate", () => {
	it("clears the caches at once and purges once after a quiet period", async () => {
		vi.useFakeTimers();
		let loads = 0;
		const load = () => cached("revalidate-test", 60_000, async () => ++loads);
		await load();
		const purge = vi.fn(async () => true);

		revalidate(purge);
		expect(await load()).toBe(2);
		revalidate(purge);
		vi.advanceTimersByTime(PURGE_DELAY_MS - 1);
		expect(purge).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(purge).toHaveBeenCalledTimes(1);
		// The cache is cleared again right before the purge.
		expect(await load()).toBe(3);
	});
});

interface Entry<T> {
	expires: number;
	value: Promise<T>;
}

const entries = new Map<string, Entry<unknown>>();

/**
 * Memoizes an async loader per key for `ttlMs`. Concurrent callers share one in-flight request,
 * and a failed load is not cached. The CMS webhook clears everything (`revalidate.server.ts`).
 */
export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
	const now = Date.now();
	const hit = entries.get(key) as Entry<T> | undefined;
	if (hit && hit.expires > now) return hit.value;

	const value = load();
	entries.set(key, { expires: now + ttlMs, value });
	value.catch(() => {
		if (entries.get(key)?.value === value) entries.delete(key);
	});
	return value;
}

export function clearCache(): void {
	entries.clear();
}

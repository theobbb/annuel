// Only unauthenticated, public PocketBase responses belong in this cache.
// Each server process owns a bounded in-memory cache; failures are never cached.
export function create_public_cache(ttl: number, limit = 64, now = Date.now) {
	const entries = new Map<string, { expires: number; value: Promise<unknown> }>();
	return function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
		if (ttl <= 0) return load();
		const existing = entries.get(key);
		if (existing && existing.expires > now()) return existing.value as Promise<T>;
		const entry = { expires: Infinity, value: Promise.resolve().then(load) };
		entries.delete(key);
		entries.set(key, entry);
		while (entries.size > limit) entries.delete(entries.keys().next().value!);
		entry.value.then(
			() => {
				entry.expires = now() + ttl;
			},
			() => {
				if (entries.get(key) === entry) entries.delete(key);
			}
		);
		return entry.value;
	};
}

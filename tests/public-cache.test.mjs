import test from 'node:test';
import assert from 'node:assert/strict';
import { create_public_cache } from '../src/lib/server/public-cache.ts';

test('coalesces concurrent loads and expires from completion, not request start', async () => {
	let now = 0;
	const cached = create_public_cache(30, 4, () => now);
	let complete;
	let calls = 0;
	const loader = () => {
		calls++;
		return new Promise((resolve) => {
			complete = resolve;
		});
	};
	const a = cached('year', loader),
		b = cached('year', loader);
	await Promise.resolve();
	assert.equal(calls, 1);
	now = 100;
	complete('public');
	assert.equal(await a, 'public');
	assert.equal(await b, 'public');
	now = 129;
	assert.equal(await cached('year', () => Promise.resolve('changed')), 'public');
	now = 131;
	assert.equal(await cached('year', () => Promise.resolve('changed')), 'changed');
});

test('retries failures and does not let old failures evict newer work', async () => {
	const cached = create_public_cache(30, 1);
	let fail;
	const old = cached(
		'year',
		() =>
			new Promise((_, reject) => {
				fail = reject;
			})
	);
	await Promise.resolve();
	await cached('other', () => Promise.resolve('other'));
	await cached('year', () => Promise.resolve('new'));
	fail(new Error('offline'));
	await assert.rejects(old, /offline/);
	assert.equal(await cached('year', () => Promise.resolve('wrong')), 'new');
	await assert.rejects(cached('failure', () => Promise.reject(new Error('offline'))));
	assert.equal(await cached('failure', () => Promise.resolve('retry')), 'retry');
});

test('bounds memory and bypasses caching when disabled', async () => {
	const cached = create_public_cache(30, 1);
	await cached('a', () => Promise.resolve(1));
	await cached('b', () => Promise.resolve(2));
	assert.equal(await cached('a', () => Promise.resolve(3)), 3);
	const uncached = create_public_cache(0);
	assert.equal(await uncached('a', () => Promise.resolve(1)), 1);
	assert.equal(await uncached('a', () => Promise.resolve(2)), 2);
});

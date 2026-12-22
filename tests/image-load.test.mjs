import test from 'node:test';
import assert from 'node:assert/strict';
import { observeImage } from '../src/lib/utils/image-load.ts';

class FakeImage extends EventTarget {
	complete = false;
	naturalWidth = 0;
	currentSrc = 'first.png';
	src = 'first.png';
	decode = async () => {};
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('cached images still enter loading before ready; duplicate load events are harmless', async () => {
	const image = new FakeImage();
	image.complete = true;
	image.naturalWidth = 100;
	const states = [];
	const stop = observeImage(image, (state) => states.push(state));
	assert.deepEqual(states, ['loading']);
	await settle();
	image.dispatchEvent(new Event('load'));
	await settle();
	assert.deepEqual(states, ['loading', 'loaded']);
	stop();
});

test('usable images survive rejected decode and native listeners remain intact', async () => {
	const image = new FakeImage();
	image.decode = async () => {
		throw new Error('unsupported decode');
	};
	let nativeLoads = 0;
	image.addEventListener('load', () => nativeLoads++);
	const states = [];
	const stop = observeImage(image, (state) => states.push(state));
	image.complete = true;
	image.naturalWidth = 100;
	image.dispatchEvent(new Event('load'));
	await settle();
	assert.deepEqual(states, ['loading', 'loaded']);
	assert.equal(nativeLoads, 1);
	stop();
});

test('broken cached images and network errors settle without revealing broken artwork', async () => {
	const image = new FakeImage();
	image.complete = true;
	const states = [];
	const stop = observeImage(image, (state) => states.push(state));
	assert.deepEqual(states, ['loading', 'error']);
	stop();
	image.complete = false;
	const later = [];
	const stopLater = observeImage(image, (state) => later.push(state));
	image.dispatchEvent(new Event('error'));
	await settle();
	assert.deepEqual(later, ['loading', 'error']);
	stopLater();
});

test('unmount, errors and replaced sources invalidate pending decodes', async () => {
	for (const scenario of ['unmount', 'error', 'replace']) {
		const image = new FakeImage();
		image.complete = true;
		image.naturalWidth = 100;
		let resolve;
		image.decode = () =>
			new Promise((done) => {
				resolve = done;
			});
		const states = [];
		const stop = observeImage(image, (state) => states.push(state));
		if (scenario === 'unmount') stop();
		if (scenario === 'error') image.dispatchEvent(new Event('error'));
		if (scenario === 'replace') image.currentSrc = 'second.png';
		resolve();
		await settle();
		assert.ok(!states.includes('loaded'), scenario);
		stop();
	}
});

test('responsive candidates report their own successful load without replaying duplicates', async () => {
	const image = new FakeImage();
	image.complete = true;
	image.naturalWidth = 100;
	const states = [];
	const stop = observeImage(image, (state) => states.push(state));
	await settle();
	image.currentSrc = 'second.png';
	image.dispatchEvent(new Event('load'));
	await settle();
	image.dispatchEvent(new Event('load'));
	await settle();
	assert.deepEqual(states, ['loading', 'loaded', 'loaded']);
	stop();
});

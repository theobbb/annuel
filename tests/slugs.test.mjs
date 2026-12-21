import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const module = { exports: {} };
runInNewContext(
	readFileSync(new URL('../pocketbase/pb_hooks/annuel-slugs-v1.js', import.meta.url), 'utf8'),
	{ module }
);
const { normalize } = module.exports;

test('French slugs handle composed accents, ligatures, apostrophes and Unicode separators', () => {
	assert.equal(normalize('Émilie D’Amoré'), 'emilie-damore');
	assert.equal(normalize("E\u0301milie D'Amore\u0301"), 'emilie-damore');
	assert.equal(normalize('  L’Œuvre — cœur & Æther  '), 'loeuvre-coeur-aether');
	assert.equal(normalize('Jean‑François\u00a0Dumont'), 'jean-francois-dumont');
	assert.equal(normalize('  Été / HIVER… 2026 !!! '), 'ete-hiver-2026');
});

test('slug normalization is bounded and idempotent with safe empty fallback input', () => {
	const slug = normalize('École — '.repeat(100));
	assert.ok(slug.length <= 150);
	assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
	assert.equal(normalize(slug), slug);
	assert.equal(normalize('!!!'), '');
	assert.equal(normalize(null), '');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { highlight_search } from '../src/lib/utils/search-highlight.ts';

function marked(text, query) {
	const parts = highlight_search(text, query);
	assert.equal(parts.map((p) => p.text).join(''), text);
	return parts.filter((p) => p.match).map((p) => p.text);
}

test('keeps original accents and whole Unicode graphemes', () => {
	assert.deepEqual(marked('Une École ouverte', 'ecole'), ['École']);
	assert.deepEqual(marked('E\u0301cole', 'école'), ['E\u0301cole']);
	assert.deepEqual(marked('ÉMILIE D’Amoré', 'emilie damore'), ['ÉMILIE', 'D’Amoré']);
});

test('maps ligatures and punctuation-free variants to original text', () => {
	assert.deepEqual(marked('L’Œuvre — cœur', 'loeuvre coeur'), ['L’Œuvre', 'cœur']);
	assert.deepEqual(marked('Œuvre', 'o'), ['Œ']);
	assert.deepEqual(marked('Jean-Luc', 'jeanluc'), ['Jean-Luc']);
});

test('merges overlapping matches without dropping or duplicating text', () => {
	assert.deepEqual(marked('École école', 'eco ecole'), ['École', 'école']);
	assert.deepEqual(marked('Sans résultat', '!!!'), []);
	assert.deepEqual(marked('<script>alert(1)</script>', 'script'), ['script', 'script']);
});

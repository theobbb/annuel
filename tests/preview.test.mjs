import test from 'node:test';
import assert from 'node:assert/strict';
import { is_preview } from '../src/lib/preview.ts';

test('only the explicit preview hostname or development enables preview', () => {
	assert.equal(is_preview('annuel.3xw.ca'), true);
	assert.equal(is_preview('annuel-design.uqam.ca'), false);
	assert.equal(is_preview('annuel.3xw.ca.example.com'), false);
	assert.equal(is_preview('localhost'), false);
	assert.equal(is_preview('localhost', true), true);
	assert.equal(is_preview('annuel-design.uqam.ca', true), true);
});

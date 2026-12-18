import test from 'node:test';
import assert from 'node:assert/strict';
import {
	drawer_origin,
	drawer_url,
	read_search,
	search_api_url,
	search_key
} from '../src/lib/utils/search-state.ts';

const params = { q: 'École', annee: '2025', page: 2, student_page: 3 };
test('drawer state preserves collection filters, pagination and hash', () => {
	const origin =
		'https://annuel.example/2026/projets?vue=liste&programme=abc&page=4&search=test#projects';
	const url = drawer_url(origin, params);
	assert.equal(url.searchParams.get('page'), '4');
	assert.equal(url.searchParams.get('programme'), 'abc');
	assert.equal(url.hash, '#projects');
	assert.deepEqual(read_search(url, 'recherche_'), params);
	assert.equal(drawer_origin(url), origin);
});
test('drawer state does not overwrite underlying collection query parameters', () => {
	const origin = 'https://annuel.example/2026/projets?q=original&annee=2026&page=2';
	assert.equal(drawer_origin(drawer_url(origin, params)), origin);
});
test('default pagination is omitted and values are normalized safely', () => {
	const url = search_api_url({ q: 'test', annee: '', page: 1, student_page: 1 });
	assert.equal(url.pathname, '/api/recherche');
	assert.equal(url.search, '?q=test');
	assert.deepEqual(
		read_search(
			new URL('https://annuel.example/api/recherche?q=%20test%20&page=-1&student_page=NaN')
		),
		{ q: 'test', annee: '', page: 1, student_page: 1 }
	);
	assert.equal(search_key({ ...params, q: ' École ' }), search_key(params));
});

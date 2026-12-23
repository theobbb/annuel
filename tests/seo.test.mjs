import test from 'node:test';
import assert from 'node:assert/strict';
import { canonical_url, page_seo, plain_text, json_ld, SITE_ORIGIN } from '../src/lib/seo.ts';

const url = (path) => new URL(path, 'http://localhost:5184');
const year = { id: '2026', poster: 'affiche.jpg' };

test('canonical URLs use the production origin, strip UI state, and preserve distinct pagination', () => {
	assert.equal(
		canonical_url(url('/2026/projets/ecole?media=2&recherche=1&utm_source=test#image')),
		`${SITE_ORIGIN}/2026/projets/ecole`
	);
	assert.equal(
		canonical_url(url('/2026/projets?page=2&vue=liste&annees=1')),
		`${SITE_ORIGIN}/2026/projets?page=2&vue=liste`
	);
	assert.equal(
		canonical_url(url('/2026/projets?page=1&vue=grille')),
		`${SITE_ORIGIN}/2026/projets`
	);
	assert.equal(
		canonical_url(url('/2026/projets?page=2&programme=design')),
		`${SITE_ORIGIN}/2026/projets`
	);
});

test('metadata describes the visible project and its actual authors rather than inheriting the year title', () => {
	const student = {
		id: 's',
		slug: 'emilie-damore',
		year: '2025',
		first_name: 'Émilie',
		last_name: 'd’Amore'
	};
	const seo = page_seo(
		url('/2026/projets/ecole?media=1'),
		{
			year,
			project: {
				id: 'p',
				name: 'École',
				description: '**Design** pour [tout le monde](https://example.com).',
				files: ['video.mp4', 'ecole.jpg'],
				expand: { students: [student] }
			}
		},
		'https://api.example.com/'
	);
	assert.equal(seo.title, 'École — Annuel de design 2026');
	assert.equal(seo.description, 'Design pour tout le monde.');
	assert.equal(seo.image, 'https://api.example.com/api/files/projects/p/ecole.jpg?thumb=1200x0');
	assert.equal(
		seo.structured_data['@graph'][1].mainEntity.author[0].url,
		`${SITE_ORIGIN}/2025/finissant-es/emilie-damore`
	);
	assert.equal(seo.noindex, false);
});

test('student descriptions reflect the visible portfolio, not the retired biography', () => {
	const seo = page_seo(
		url('/2026/finissant-es/emilie'),
		{
			year,
			student: {
				id: 's',
				first_name: 'Émilie',
				last_name: 'd’Amore',
				description: 'Unused biography',
				headshot: 'portrait.jpg'
			}
		},
		'https://api.example.com'
	);
	assert.equal(
		seo.description,
		'Émilie d’Amore est finissant.e de l’École de design de l’UQAM, promotion 2026. Découvrez ses projets.'
	);
	assert.doesNotMatch(seo.description, /Unused/);
	assert.equal(seo.structured_data['@graph'][1]['@type'], 'ProfilePage');
	assert.match(seo.image_alt, /Portrait/);
});

test('filters and errors are not indexed; normal pages remain indexable', () => {
	for (const path of [
		'/2026/projets?programme=design',
		'/2026/finissant-es?filtre=equipe',
		'/2026/projets?search=abc'
	]) {
		const seo = page_seo(url(path), { year }, 'https://api.example.com');
		assert.equal(seo.noindex, true);
		assert.equal(seo.structured_data, undefined);
	}
	assert.equal(page_seo(url('/2026'), { year }, '').noindex, false);
	assert.equal(page_seo(url('/missing'), {}, '', 404).noindex, true);
});

test('descriptions decode French text and JSON-LD cannot close its script element', () => {
	assert.equal(
		plain_text('## L’**œuvre** &amp; &#233;tude\n\n[Projet](https://example.com)'),
		'L’œuvre & étude Projet'
	);
	const value = { name: '</script><script>alert(1)</script>\u2028' };
	assert.ok(!json_ld(value).includes('<'));
	assert.deepEqual(JSON.parse(json_ld(value)), value);
});

test('out-of-range collection pages canonicalize to their actual clamped page', () => {
	const seo = page_seo(url('/2026/projets?page=999'), { year, projects: [{ id: 'p' }] }, '');
	assert.equal(seo.canonical, `${SITE_ORIGIN}/2026/projets`);
	assert.doesNotMatch(seo.title, /Page 999/);
});

test('every public page has a distinct French title and description without needing biographies', () => {
	const paths = [
		'/2026',
		'/2026/projets',
		'/2026/finissant-es',
		'/2026/programmes',
		'/archives',
		'/credits'
	];
	const metadata = paths.map((path) =>
		page_seo(url(path), path.startsWith('/2026') ? { year } : {}, 'https://api.example.com')
	);
	assert.equal(new Set(metadata.map((seo) => seo.title)).size, paths.length);
	assert.equal(new Set(metadata.map((seo) => seo.description)).size, paths.length);
	for (const seo of metadata) {
		assert.ok(seo.title.trim());
		assert.ok(seo.description.trim());
		assert.ok(seo.description.length <= 170);
		assert.doesNotMatch(seo.title + seo.description, /undefined|<[^>]*>/);
	}
});

test('project and student metadata have complete fallbacks when descriptions or images are absent', () => {
	const project_seo = page_seo(
		url('/2026/projets/ecole'),
		{ year, project: { id: 'p', name: 'École' } },
		'https://api.example.com'
	);
	assert.equal(
		project_seo.description,
		'École, un projet présenté à l’Annuel de design 2026 de l’École de design de l’UQAM.'
	);
	const student_seo = page_seo(
		url('/2026/finissant-es/emilie'),
		{ student: { id: 's', year: '2026', first_name: 'Émilie', last_name: 'd’Amore' } },
		'https://api.example.com'
	);
	assert.equal(student_seo.title, 'Émilie d’Amore — Annuel de design 2026');
	assert.match(student_seo.description, /promotion 2026/);
});

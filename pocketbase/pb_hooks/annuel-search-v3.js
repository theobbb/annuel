// Search v3 exposes stable slugs; the v1 normalizer remains available for backfills.
const { normalize } = require(__hooks + '/annuel-search-v1.js');

function search(event) {
	const preview = event.requestInfo().headers['x_annuel_preview_read'] === '1';
	const raw = event.request.url.query().get('q').trim();
	if (raw.length > 200) throw new BadRequestError('La recherche est limitée à 200 caractères.');
	const query = normalize(raw);
	const tokens = [...new Set(query.split(' ').filter(Boolean))];
	if (tokens.length > 12) throw new BadRequestError('La recherche est limitée à 12 mots.');
	const year = event.request.url.query().get('annee');
	if (year && !/^\d{4}$/.test(year)) throw new BadRequestError('Année invalide.');
	const perPage = 20;
	const requested = Number(event.request.url.query().get('page') || 1);
	const requestedPage = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
	const empty = {
		query: raw,
		page: 1,
		perPage,
		totalItems: 0,
		totalPages: 0,
		items: [],
		students: { page: 1, perPage: 6, totalItems: 0, totalPages: 0, items: [] }
	};
	event.response.header().set('Cache-Control', 'no-store');
	if (!tokens.length) return event.json(200, empty);

	const params = { exact: query, compact: query.replace(/ /g, ''), year };
	const visibleStudent = `FROM json_each(p.students) linked
		JOIN students s ON s.id = linked.value
		JOIN years sy ON sy.id = s.year
		WHERE s.draft = false${preview ? '' : ' AND sy.draft = false'}`;
	const publicStudent = visibleStudent;
	// Input is always bound. SQL fragments contain only these fixed identifiers.
	function match(field, key, prefix) {
		if (prefix) return `(' ' || ${field}) LIKE {:${key}}`;
		return `(${field} LIKE {:${key}} OR replace(${field}, ' ', '') LIKE {:${key}})`;
	}
	const titleMatches = [],
		contributorMatches = [],
		titlePrefixes = [],
		contributorPrefixes = [];
	tokens.forEach((token, i) => {
		params['token' + i] = '%' + token + '%';
		params['prefix' + i] = '% ' + token + '%';
		titleMatches.push(match('p.search_title', 'token' + i, false));
		contributorMatches.push(
			'(' +
				match('p.search_title', 'token' + i, false) +
				' OR ' +
				match('s.search_name', 'token' + i, false) +
				')'
		);
		titlePrefixes.push(match('p.search_title', 'prefix' + i, true));
		contributorPrefixes.push(
			'(' +
				match('p.search_title', 'prefix' + i, true) +
				' OR ' +
				match('s.search_name', 'prefix' + i, true) +
				')'
		);
	});
	// All words must match the title or the title plus one contributor. This
	// prevents assembling a person's name from two unrelated contributors.
	const where = `p.draft = false${preview ? '' : ' AND y.draft = false'}
 ${year ? ' AND p.year = {:year}' : ''}
 AND (
		(${titleMatches.join(' AND ')}) OR EXISTS (
			SELECT 1 ${publicStudent} AND ${contributorMatches.join(' AND ')}
		))`;
	const from = 'FROM projects p JOIN years y ON y.id = p.year';
	const count = new DynamicModel({ total: 0 });
	event.app
		.db()
		.newQuery(`SELECT COUNT(*) AS total ${from} WHERE ${where}`)
		.bind(params)
		.one(count);
	const totalItems = count.total;
	const totalPages = Math.ceil(totalItems / perPage);
	const page = Math.min(requestedPage, Math.max(1, totalPages));
	params.limit = perPage;
	params.offset = (page - 1) * perPage;
	const results = arrayOf(
		new DynamicModel({ id: '', slug: '', name: '', year: '', thumbnail: '', students: '' })
	);
	const rank = `CASE
		WHEN p.search_title = {:exact} OR replace(p.search_title, ' ', '') = {:compact}
			OR EXISTS (SELECT 1 ${publicStudent} AND (s.search_name = {:exact} OR replace(s.search_name, ' ', '') = {:compact})) THEN 0
		WHEN (${titlePrefixes.join(' AND ')})
			OR EXISTS (SELECT 1 ${publicStudent} AND ${contributorPrefixes.join(' AND ')}) THEN 1
		ELSE 2 END`;
	event.app
		.db()
		.newQuery(
			`SELECT p.id, p.slug, p.name, p.year, p.thumbnail,
		(SELECT json_group_array(json_object('id', s.id, 'slug', s.slug, 'first_name', s.first_name, 'last_name', s.last_name, 'year', s.year)) ${visibleStudent}) AS students
		${from} WHERE ${where}
		ORDER BY ${rank}, p.year DESC, p.search_title, p.id
		LIMIT {:limit} OFFSET {:offset}`
		)
		.bind(params)
		.all(results);

	const studentWhere = `s.draft = false${preview ? '' : ' AND sy.draft = false'}
  ${year ? ' AND s.year = {:year}' : ''}
  AND ${tokens.map((_, i) => match('s.search_name', 'token' + i, false)).join(' AND ')}`;
	const studentFrom = 'FROM students s JOIN years sy ON sy.id = s.year';
	const studentCount = new DynamicModel({ total: 0 });
	event.app
		.db()
		.newQuery(`SELECT COUNT(*) AS total ${studentFrom} WHERE ${studentWhere}`)
		.bind(params)
		.one(studentCount);
	const studentTotalPages = Math.ceil(studentCount.total / 6);
	const requestedStudentPage = Number(event.request.url.query().get('student_page') || 1);
	const studentPage = Math.min(
		Number.isSafeInteger(requestedStudentPage) && requestedStudentPage > 0
			? requestedStudentPage
			: 1,
		Math.max(1, studentTotalPages)
	);
	params.studentOffset = (studentPage - 1) * 6;
	const studentResults = arrayOf(
		new DynamicModel({
			id: '',
			slug: '',
			first_name: '',
			last_name: '',
			year: '',
			headshot: '',
			program: ''
		})
	);
	const studentRank = `CASE WHEN s.search_name = {:exact} OR replace(s.search_name, ' ', '') = {:compact} THEN 0
  WHEN ${tokens.map((_, i) => match('s.search_name', 'prefix' + i, true)).join(' AND ')} THEN 1 ELSE 2 END`;
	event.app
		.db()
		.newQuery(
			`SELECT s.id, s.slug, s.first_name, s.last_name, s.year, s.headshot, s.program
  ${studentFrom} WHERE ${studentWhere} ORDER BY ${studentRank}, s.year DESC, s.search_name, s.id LIMIT 6 OFFSET {:studentOffset}`
		)
		.bind(params)
		.all(studentResults);
	return event.json(200, {
		students: {
			page: studentPage,
			perPage: 6,
			totalItems: studentCount.total,
			totalPages: studentTotalPages,
			items: studentResults
		},
		query: raw,
		page,
		perPage,
		totalItems,
		totalPages,
		items: results.map((row) => ({
			id: row.id,
			slug: row.slug,
			name: row.name,
			year: row.year,
			thumbnail: row.thumbnail,
			students: JSON.parse(row.students || '[]')
		}))
	});
}

module.exports = { search };

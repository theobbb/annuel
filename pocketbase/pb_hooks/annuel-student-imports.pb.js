routerAdd(
	'POST',
	'/api/annuel/editions/{year}/students/import',
	(e) => require(__hooks + '/annuel-student-imports.js').import_students(e),
	$apis.requireAuth('editors'),
	$apis.bodyLimit(512 * 1024 * 1024)
);
routerAdd(
	'GET',
	'/api/annuel/claim-options',
	(e) => {
		e.response.header().set('Cache-Control', 'private, no-store');
		const records = e.app.findRecordsByFilter(
			'students',
			'year = {:year} && owner = "" && draft = false && draft_of = ""',
			'last_name,first_name',
			0,
			0,
			{ year: e.auth.getString('year') }
		);
		return e.json(200, {
			students: records.map((record) => ({
				id: record.id,
				first_name: record.getString('first_name'),
				last_name: record.getString('last_name'),
				headshot: record.getString('headshot')
			}))
		});
	},
	$apis.requireAuth('student_accounts')
);
routerAdd(
	'POST',
	'/api/annuel/claim',
	(e) => require(__hooks + '/annuel-student-imports.js').claim(e),
	$apis.requireAuth('student_accounts')
);

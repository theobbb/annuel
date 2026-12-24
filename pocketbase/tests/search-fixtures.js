migrate((app) => {
	function add(collection, values) {
		if (values.id && collection !== 'years') values.id = values.id.padEnd(15, '0').slice(0, 15);
		const record = new Record(app.findCollectionByNameOrId(collection));
		for (const key in values) record.set(key, values[key]);
		if (collection === 'projects' && !values.draft) {
			// Positive fixtures contain actual media; retain the draft as a legacy empty record.
			record.set('files', [
				$filesystem.fileFromBytes(
					[
						137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8,
						4, 0, 0, 0, 181, 28, 12, 2, 0, 0, 0, 11, 73, 68, 65, 84, 120, 218, 99, 252, 255, 31, 0,
						3, 3, 2, 0, 239, 3, 167, 229, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130
					],
					'fixture.png'
				)
			]);
		}
		app.save(record);
		return record;
	}
	add('globals', { introduction: 'Search test' });
	add('years', { id: '2025' });
	add('years', { id: '2026' });
	add('years', { id: '2027', draft: true });
	const type = add('program_types', { name: 'Baccalauréat' });
	const design = add('programs', {
		id: 'designprogram01',
		name: 'Design graphique',
		code: 'DG',
		description: 'Test',
		type: type.id
	});
	const environment = add('programs', {
		id: 'envirprogram001',
		name: 'Design environnement',
		code: 'ENV',
		description: 'Test',
		type: type.id
	});
	add('students', { first_name: 'Camille', last_name: 'Seule', year: '2026', program: design.id });
	for (let i = 0; i < 8; i++)
		add('students', {
			first_name: 'Zoé',
			last_name: 'Test ' + i,
			year: '2026',
			program: design.id
		});
	const emilie = add('students', {
		id: 'emilietest000001',
		first_name: 'Émilie',
		last_name: 'D’Amoré',
		program: design.id,
		year: '2026'
	});
	const chloe = add('students', {
		id: 'chloetest000001',
		first_name: 'Chloé',
		last_name: 'Tremblay',
		program: environment.id,
		year: '2025'
	});
	for (const id of ['slugstudent0001', 'slugstudent0002'])
		add('students', {
			id,
			first_name: 'Collision',
			last_name: 'Slug',
			year: '2026',
			program: design.id
		});
	for (const id of ['slugproject0001', 'slugproject0002'])
		add('projects', { id, name: 'Slug migration collision', year: '2026', students: [emilie.id] });
	const hidden = add('students', {
		id: 'hiddentest00001',
		first_name: 'Secretstudent',
		last_name: 'Hidden',
		year: '2026',
		draft: true
	});
	const privateYear = add('students', {
		id: 'privateyear0001',
		first_name: 'Privateyear',
		last_name: 'Hidden',
		year: '2027'
	});
	add('projects', {
		id: 'exacttitle00001',
		name: 'École',
		year: '2026',
		students: [emilie.id],
		description: 'MetadataOnlyNeedle',
		teacher: 'TeacherOnlyNeedle'
	});
	add('projects', {
		id: 'prefixmatch0001',
		name: 'École ouverte',
		year: '2025',
		students: [chloe.id]
	});
	add('projects', {
		id: 'substring000001',
		name: 'Une préécole',
		year: '2026',
		students: [chloe.id]
	});
	add('projects', {
		id: 'ligature0000001',
		name: 'L’Œuvre — cœur',
		year: '2026',
		students: [emilie.id]
	});
	add('projects', {
		id: 'collaborate0001',
		name: 'Atelier commun',
		year: '2026',
		students: [emilie.id, chloe.id]
	});
	add('projects', { name: 'Secretproject', year: '2026', students: [emilie.id], draft: true });
	add('projects', { name: 'Secretproject', year: '2027', students: [privateYear.id] });
	add('projects', {
		name: 'Published with hidden author',
		year: '2026',
		students: [hidden.id, emilie.id]
	});
	for (let i = 0; i < 25; i++)
		add('projects', {
			name: 'Pagination ' + String(i).padStart(2, '0'),
			year: '2026',
			students: [emilie.id]
		});
	const editor = new Record(app.findCollectionByNameOrId('editors'));
	editor.setEmail('editor@example.invalid');
	editor.setPassword('annuel-test-only-password-4928');
	editor.setVerified(true);
	app.save(editor);
});

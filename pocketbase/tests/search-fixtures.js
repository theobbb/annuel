migrate((app) => {
	function add(collection, values) {
		if (values.id && collection !== 'years') values.id = values.id.padEnd(15, '0').slice(0, 15);
		const record = new Record(app.findCollectionByNameOrId(collection));
		for (const key in values) record.set(key, values[key]);
		app.save(record);
		return record;
	}
	add('globals', { introduction: 'Search test' });
	add('years', { id: '2025' });
	add('years', { id: '2026' });
	add('years', { id: '2027', draft: true });
	const emilie = add('students', {
		id: 'emilietest000001',
		first_name: 'Émilie',
		last_name: 'D’Amoré',
		year: '2026'
	});
	const chloe = add('students', {
		id: 'chloetest000001',
		first_name: 'Chloé',
		last_name: 'Tremblay',
		year: '2025'
	});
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

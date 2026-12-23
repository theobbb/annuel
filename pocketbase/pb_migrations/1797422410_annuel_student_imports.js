// Profiles exist independently of accounts; students claim through a transaction.
migrate(
	(app) => {
		const editions = app.findCollectionByNameOrId('annuel_editions');
		editions.fields.add(new BoolField({ name: 'students_imported' }));
		app.save(editions);
		for (const edition of app.findAllRecords('annuel_editions')) {
			edition.set('registration_open', false);
			app.save(edition);
		}
		const students = app.findCollectionByNameOrId('students');
		const editor = '@request.auth.collectionName = "editors" && @request.auth.verified = true';
		students.createRule = students.deleteRule = editor;
		for (const rule of ['listRule', 'viewRule'])
			students[rule] = students[rule].replace(
				'year = @request.auth.year',
				'year = @request.auth.year && draft = false && draft_of = ""'
			);
		app.save(students);
	},
	() => {
		throw new Error('Add a corrective migration to change student onboarding.');
	}
);

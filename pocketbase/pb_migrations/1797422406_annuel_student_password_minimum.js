// Keep password validation in the auth collection so every write path agrees.
migrate(
	(app) => {
		const accounts = app.findCollectionByNameOrId('student_accounts');
		accounts.fields.getByName('password').min = 8;
		app.save(accounts);
	},
	() => {
		throw new Error('Add a corrective migration to change the student password policy.');
	}
);

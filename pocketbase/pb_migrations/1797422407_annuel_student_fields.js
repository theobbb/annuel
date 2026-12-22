// These student fields are intentionally retired; headshots remain admin-managed.
migrate(
	(app) => {
		const students = app.findCollectionByNameOrId('students');
		students.fields.removeByName('description');
		students.fields.removeByName('pronouns');
		app.save(students);
	},
	() => {
		throw new Error('Removed student data cannot be restored by a down migration.');
	}
);

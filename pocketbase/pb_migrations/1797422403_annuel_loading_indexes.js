// Support year catalogs, publication counts, programme totals and team lists.
// These indexes change no records, rules or seeded frontend ordering.
const indexes = [
	['projects', 'idx_annuel_projects_year_draft', 'year, draft'],
	['students', 'idx_annuel_students_year_draft_name', 'year, draft, last_name'],
	['students', 'idx_annuel_students_program_year_draft', 'program, year, draft'],
	['members', 'idx_annuel_members_year_name', 'year, name']
];

migrate(
	(app) => {
		for (const [name, index, fields] of indexes) {
			const collection = app.findCollectionByNameOrId(name);
			if (!collection.indexes.some((sql) => sql.includes(index))) {
				collection.indexes.push(`CREATE INDEX ${index} ON ${name} (${fields})`);
				app.save(collection);
			}
		}
	},
	(app) => {
		for (const [name, index] of indexes) {
			const collection = app.findCollectionByNameOrId(name);
			collection.indexes = collection.indexes.filter((sql) => !sql.includes(index));
			app.save(collection);
		}
	}
);

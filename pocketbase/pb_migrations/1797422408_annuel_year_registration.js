// Registration uses the edition's year ID; retain existing open/closed settings.
migrate(
	(app) => {
		const editions = app.findCollectionByNameOrId('annuel_editions');
		editions.indexes = editions.indexes.filter(
			(index) => !index.includes('idx_annuel_edition_token')
		);
		editions.fields.removeByName('registration_token');
		app.save(editions);
	},
	() => {
		throw new Error('Add a corrective migration to change edition registration.');
	}
);

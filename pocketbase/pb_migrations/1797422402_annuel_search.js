migrate(
	(app) => {
		const normalize = require(__hooks + '/annuel-search-v1.js').normalize;
		for (const [name, field] of [
			['projects', 'search_title'],
			['students', 'search_name']
		]) {
			const collection = app.findCollectionByNameOrId(name);
			collection.fields.add(new TextField({ name: field, hidden: true }));
			app.save(collection);
			// Bound SQL updates backfill the search fields without changing content
			// timestamps, files, draft state, or publication hooks.
			let offset = 0;
			while (true) {
				const records = app.findRecordsByFilter(name, '', 'id', 200, offset);
				for (const record of records) {
					const text =
						name === 'projects'
							? record.getString('name')
							: record.getString('first_name') + ' ' + record.getString('last_name');
					app
						.db()
						.newQuery('UPDATE ' + name + ' SET ' + field + ' = {:text} WHERE id = {:id}')
						.bind({ text: normalize(text), id: record.id })
						.execute();
				}
				if (records.length < 200) break;
				offset += records.length;
			}
		}
	},
	() => {
		throw new Error(
			'Remove the search hooks before reverting search fields with a corrective migration.'
		);
	}
);

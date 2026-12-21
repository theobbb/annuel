migrate(
	(app) => {
		const assign = require(__hooks + '/annuel-slugs-v1.js').assign;
		for (const name of ['projects', 'students']) {
			const collection = app.findCollectionByNameOrId(name);
			collection.fields.add(
				new TextField({
					name: 'slug',
					max: 180,
					pattern: '^[a-z0-9]+(-[a-z0-9]+)*$'
				})
			);
			app.save(collection);
			let offset = 0;
			while (true) {
				const records = app.findRecordsByFilter(name, '', 'id', 200, offset);
				for (const record of records) {
					assign(record, app);
					// Preserve timestamps, files, publication state and relation IDs.
					app
						.db()
						.newQuery('UPDATE ' + name + ' SET slug = {:slug} WHERE id = {:id}')
						.bind({ slug: record.getString('slug'), id: record.id })
						.execute();
				}
				if (records.length < 200) break;
				offset += records.length;
			}
			collection.indexes.push(
				`CREATE UNIQUE INDEX idx_annuel_${name}_year_slug ON ${name} (year, slug)`
			);
			app.save(collection);
		}
	},
	() => {
		throw new Error(
			'Restore a backup or add a corrective migration before removing assigned public slugs.'
		);
	}
);

// Read-only website preview access. The trusted marker is set by server middleware.
migrate(
	(app) => {
		for (const name of ['years', 'students', 'projects', 'members', 'sponsors', 'program_stats']) {
			const collection = app.findCollectionByNameOrId(name);
			const preview =
				'@request.headers.x_annuel_preview_read = "1"' +
				(['students', 'projects'].includes(name) ? ' && draft = false' : '');
			for (const rule of ['listRule', 'viewRule']) {
				collection[rule] = '(' + collection[rule] + ') || (' + preview + ')';
			}
			app.save(collection);
		}
	},
	() => {
		throw new Error('Add a corrective migration to change preview access.');
	}
);

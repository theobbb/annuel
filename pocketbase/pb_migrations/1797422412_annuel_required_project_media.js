// A project needs media in `files`; its optional thumbnail does not count.
migrate(
	(app) => {
		const projects = app.findCollectionByNameOrId('projects');
		projects.fields.getByName('files').required = true;
		app.save(projects);
	},
	() => {
		throw new Error('Add a corrective migration to change project media requirements.');
	}
);

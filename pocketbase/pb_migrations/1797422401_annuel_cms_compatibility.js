// Adapt the legacy baseline to the shared CMS verified-editor model.
// Keep existing collections, record IDs and file storage compatible with imports.
migrate(
	(app) => {
		const editors = app.findCollectionByNameOrId('editors');
		if (
			!editors.isAuth() ||
			!editors.passwordAuth.enabled ||
			!editors.passwordAuth.identityFields.includes('email')
		) {
			throw new Error('Install the shared CMS integration before applying Annuel migrations.');
		}

		const editor = '@request.auth.collectionName = "editors" && @request.auth.verified = true';
		const publishedYear = 'year.draft = false';
		const collections = [
			'globals',
			'member_roles',
			'members',
			'program_types',
			'programs',
			'projects',
			'socials',
			'sponsors',
			'students',
			'years'
		];
		for (const name of collections) {
			const collection = app.findCollectionByNameOrId(name);
			let publicRead = '';
			if (name === 'years') publicRead = 'draft = false';
			if (name === 'students' || name === 'projects') {
				publicRead = 'draft = false && ' + publishedYear;
			}
			if (name === 'members' || name === 'sponsors') publicRead = publishedYear;
			collection.listRule = collection.viewRule = publicRead
				? '(' + publicRead + ') || (' + editor + ')'
				: '';
			collection.createRule = collection.updateRule = collection.deleteRule = editor;
			app.save(collection);
		}

		const stats = app.findCollectionByNameOrId('program_stats');
		stats.listRule = stats.viewRule = '(' + publishedYear + ') || (' + editor + ')';
		app.save(stats);

		// Retain legacy records for import, but remove the old authentication path.
		for (const name of ['sessions', 'users']) {
			const collection = app.findCollectionByNameOrId(name);
			collection.listRule = collection.viewRule = null;
			collection.createRule = collection.updateRule = collection.deleteRule = null;
			if (collection.isAuth()) {
				collection.authRule = null;
				collection.manageRule = null;
			}
			app.save(collection);
		}

		// The current CMS tenant config already exposes a project-tags view.
		const tags = new Collection({
			name: 'project_tags',
			type: 'base',
			listRule: '',
			viewRule: '',
			createRule: editor,
			updateRule: editor,
			deleteRule: editor,
			fields: [
				{ name: 'name', type: 'text', required: true, presentable: true },
				{ name: 'created', type: 'autodate', onCreate: true },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			]
		});
		app.save(tags);
		const projects = app.findCollectionByNameOrId('projects');
		projects.fields.add(new RelationField({ name: 'tags', collectionId: tags.id, maxSelect: 99 }));
		app.save(projects);
	},
	() => {
		throw new Error(
			'Restore a backup or add a corrective migration to change CMS access; legacy access is not restored automatically.'
		);
	}
);

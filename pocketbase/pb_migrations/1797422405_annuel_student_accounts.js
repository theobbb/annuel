// New editions use direct records owned by email/password student accounts.
migrate(
	(app) => {
		const editor = '@request.auth.collectionName = "editors" && @request.auth.verified = true';
		const student = '@request.auth.collectionName = "student_accounts"';
		const accounts = new Collection({
			name: 'student_accounts',
			type: 'auth',
			passwordAuth: { enabled: true, identityFields: ['email'] },
			authRule: '',
			listRule: editor,
			viewRule: '(' + editor + ') || id = @request.auth.id',
			createRule: null,
			updateRule: editor,
			deleteRule: editor,
			manageRule: editor,
			fields: [
				{
					name: 'year',
					type: 'relation',
					required: true,
					maxSelect: 1,
					collectionId: app.findCollectionByNameOrId('years').id
				}
			]
		});
		app.save(accounts);
		app.save(
			new Collection({
				name: 'annuel_editions',
				type: 'base',
				listRule: editor,
				viewRule: editor,
				createRule: null,
				updateRule: null,
				deleteRule: editor,
				fields: [
					{
						name: 'year',
						type: 'relation',
						required: true,
						maxSelect: 1,
						collectionId: app.findCollectionByNameOrId('years').id,
						cascadeDelete: true
					},
					{ name: 'registration_token', type: 'text', hidden: true, required: true },
					{ name: 'registration_open', type: 'bool' },
					{ name: 'roadmap', type: 'json' }
				],
				indexes: [
					'CREATE UNIQUE INDEX idx_annuel_edition_year ON annuel_editions (year)',
					'CREATE UNIQUE INDEX idx_annuel_edition_token ON annuel_editions (registration_token)'
				]
			})
		);
		for (const name of ['students', 'projects']) {
			const collection = app.findCollectionByNameOrId(name);
			collection.fields.add(
				new RelationField({ name: 'owner', collectionId: accounts.id, maxSelect: 1 })
			);
			const own = '(' + student + ' && owner = @request.auth.id)';
			const cohort = '(' + student + ' && year = @request.auth.year)';
			const publicRead = '(draft = false && year.draft = false)';
			// The cohort directory supplies collaborator names before launch. Projects are
			// visible only to their creator and credited students until publication.
			const read =
				name === 'students' ? cohort : '(' + student + ' && students.owner ?= @request.auth.id)';
			collection.listRule = collection.viewRule = [publicRead, '(' + editor + ')', own, read].join(
				' || '
			);
			collection.createRule = '(' + editor + ') || (' + student + ')';
			collection.updateRule = collection.deleteRule = '(' + editor + ') || ' + own;
			if (name === 'students')
				collection.indexes.push(
					'CREATE UNIQUE INDEX idx_annuel_student_owner ON students (owner) WHERE owner != ""'
				);
			app.save(collection);
		}
		const years = app.findCollectionByNameOrId('years');
		years.listRule = years.viewRule =
			'(draft = false) || (' + editor + ') || (' + student + ' && id = @request.auth.year)';
		app.save(years);
	},
	() => {
		throw new Error('Restore a backup or add a corrective migration.');
	}
);

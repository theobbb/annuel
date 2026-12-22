onRecordCreateRequest(
	(e) => require(__hooks + '/annuel-accounts.js').content(e, true),
	'students',
	'projects'
);
onRecordUpdateRequest(
	(e) => require(__hooks + '/annuel-accounts.js').content(e, false),
	'students',
	'projects'
);

// Authenticated field metadata for the library editors. No auth collections,
// private ownership fields, or admin-only portrait controls are exposed.
routerAdd(
	'GET',
	'/api/annuel/student-schema',
	(e) => {
		e.response.header().set('Cache-Control', 'private, no-store');
		return e.json(200, {
			version: 1,
			collections: ['students', 'projects', 'programs', 'program_types'].map((name) => {
				const collection = e.app.findCollectionByNameOrId(name);
				return {
					id: collection.id,
					name,
					type: collection.type,
					fields: collection.fields
						.filter(
							(field) =>
								!field.getHidden() &&
								field.getName() !== 'owner' &&
								!(name === 'students' && field.getName() === 'headshot')
						)
						.map((field) => ({ ...JSON.parse(JSON.stringify(field)), type: field.type() }))
				};
			})
		});
	},
	$apis.requireAuth('student_accounts')
);

onRecordEnrich((e) => {
	// A cohort directory is needed for crediting collaborators, not for sharing
	// another student's contact email before launch.
	const auth = e.requestInfo.auth;
	if (
		auth &&
		auth.collection().name === 'student_accounts' &&
		e.record.getString('owner') !== auth.id
	) {
		e.record.hide('email');
	}
	e.next();
}, 'students');

routerAdd(
	'POST',
	'/api/annuel/editions',
	(e) => {
		const helper = require(__hooks + '/annuel-accounts.js');
		helper.editor(e);
		const body = new DynamicModel({ year: '' });
		e.bindBody(body);
		if (!/^[0-9]{4}$/.test(body.year)) throw new BadRequestError('Année invalide.');
		e.app.runInTransaction((app) => {
			if (helper.edition(app, body.year))
				throw new BadRequestError('Cette année est déjà initialisée.');
			const existing = app.findRecordsByFilter('years', 'id = {:year}', '', 1, 0, {
				year: body.year
			})[0];
			// Never turn an archived year into a new registration cohort.
			if (existing) throw new BadRequestError('Choisissez une nouvelle année.');
			const year = new Record(app.findCollectionByNameOrId('years'));
			year.set('id', body.year);
			year.set('draft', true);
			app.save(year);
			const setup = new Record(app.findCollectionByNameOrId('annuel_editions'));
			setup.set('year', body.year);
			setup.set('registration_token', $security.randomString(64));
			setup.set('registration_open', true);
			setup.set('roadmap', []);
			app.save(setup);
		});
		return e.json(201, { year: body.year });
	},
	$apis.requireAuth('editors')
);

routerAdd(
	'GET',
	'/api/annuel/editions/{year}',
	(e) => {
		const helper = require(__hooks + '/annuel-accounts.js');
		helper.editor(e);
		const setup = helper.edition(e.app, e.request.pathValue('year'));
		if (!setup) return e.json(200, { edition: null });
		return e.json(200, {
			edition: {
				registration_open: setup.getBool('registration_open'),
				token: setup.getString('registration_token'),
				roadmap: setup.get('roadmap')
			}
		});
	},
	$apis.requireAuth('editors')
);

routerAdd(
	'PATCH',
	'/api/annuel/editions/{year}',
	(e) => {
		const helper = require(__hooks + '/annuel-accounts.js');
		helper.editor(e);
		const body = new DynamicModel({ registration_open: false, roadmap: [] });
		e.bindBody(body);
		e.app.runInTransaction((app) => {
			const setup = helper.edition(app, e.request.pathValue('year'));
			if (!setup) throw new NotFoundError();
			setup.set('registration_open', body.registration_open);
			setup.set(
				'roadmap',
				body.roadmap.filter((s) =>
					['edition', 'registration', 'profiles', 'team', 'review'].includes(s)
				)
			);
			app.save(setup);
		});
		return e.noContent(204);
	},
	$apis.requireAuth('editors')
);

routerAdd('POST', '/api/annuel/register', (e) => {
	e.response.header().set('Cache-Control', 'private, no-store');
	const body = new DynamicModel({
		token: '',
		email: '',
		password: '',
		passwordConfirm: '',
		first_name: '',
		last_name: ''
	});
	e.bindBody(body);
	if (!/^[A-Za-z0-9]{64}$/.test(body.token) || body.password !== body.passwordConfirm) {
		throw new BadRequestError('Vérifiez le lien et la confirmation du mot de passe.');
	}
	// app.save validates password/email/profile fields against their collection
	// definitions. Only registration-specific checks belong in this endpoint.
	e.app.runInTransaction((app) => {
		const setup = app.findRecordsByFilter(
			'annuel_editions',
			'registration_token = {:token} && registration_open = true',
			'',
			1,
			0,
			{ token: body.token }
		)[0];
		if (!setup) throw new BadRequestError('Ce lien est invalide ou les inscriptions sont fermées.');
		const account = new Record(app.findCollectionByNameOrId('student_accounts'));
		account.setEmail(body.email.trim().toLowerCase());
		account.setPassword(body.password);
		account.set('year', setup.getString('year'));
		app.save(account);
		const profile = new Record(app.findCollectionByNameOrId('students'));
		profile.set('owner', account.id);
		profile.set('year', setup.getString('year'));
		profile.set('first_name', body.first_name.trim());
		profile.set('last_name', body.last_name.trim());
		profile.set('draft', false);
		profile.set('is_latest', true);
		app.save(profile);
	});
	return e.noContent(204);
});

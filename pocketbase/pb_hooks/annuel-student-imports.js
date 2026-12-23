function name_key(first_name, last_name) {
	return require(__hooks + '/annuel-search-v1.js').normalize(first_name + ' ' + last_name);
}

function import_students(e) {
	const helper = require(__hooks + '/annuel-accounts.js');
	helper.editor(e);
	const year = e.request.pathValue('year');
	e.app.findRecordById('years', year);
	let rows;
	try {
		rows = JSON.parse(e.request.formValue('rows'));
	} catch {
		throw new BadRequestError('Vérifiez la liste des portraits.');
	}
	if (!Array.isArray(rows) || !rows.length || rows.length > 1000)
		throw new BadRequestError('Choisissez de 1 à 1000 portraits.');
	const files = rows.map((_, i) => e.findUploadedFiles('photo_' + i));
	if (files.some((photo) => photo.length !== 1))
		throw new BadRequestError('Un portrait est requis pour chaque ligne.');
	let created = 0,
		updated = 0;
	e.app.runInTransaction((app) => {
		const existing = app.findRecordsByFilter(
			'students',
			'year = {:year} && draft = false && draft_of = ""',
			'',
			0,
			0,
			{ year }
		);
		const names = existing.map((record) =>
			name_key(record.getString('first_name'), record.getString('last_name'))
		);
		const targets = new Set();
		rows.forEach((row, i) => {
			let record;
			if (row.student_id) {
				if (targets.has(row.student_id))
					throw new BadRequestError('Deux portraits ciblent la même fiche.');
				record = app.findRecordById('students', row.student_id);
				if (
					record.getString('year') !== year ||
					record.getBool('draft') ||
					record.getString('draft_of')
				)
					throw new BadRequestError('Choisissez une fiche de cette année.');
				targets.add(record.id);
				updated++;
			} else {
				const first_name = String(row.first_name || '').trim();
				const last_name = String(row.last_name || '').trim();
				const key = name_key(first_name, last_name);
				if (names.includes(key) && row.allow_duplicate !== true)
					throw new BadRequestError(
						'Un nom existe déjà. Associez le portrait ou confirmez une personne distincte.'
					);
				names.push(key);
				record = new Record(app.findCollectionByNameOrId('students'));
				record.set('year', year);
				record.set('first_name', first_name);
				record.set('last_name', last_name);
				record.set('draft', false);
				record.set('is_latest', true);
				created++;
			}
			record.set('headshot', files[i]);
			app.save(record);
		});
		let edition = helper.edition(app, year);
		if (!edition) {
			edition = new Record(app.findCollectionByNameOrId('annuel_editions'));
			edition.set('year', year);
			edition.set('registration_open', false);
			edition.set('roadmap', []);
		}
		edition.set('students_imported', true);
		app.save(edition);
	});
	return e.json(200, { created, updated });
}

function claim(e) {
	e.response.header().set('Cache-Control', 'private, no-store');
	const body = new DynamicModel({
		student_id: '',
		create_missing: false,
		first_name: '',
		last_name: ''
	});
	e.bindBody(body);
	let profile_id;
	e.app.runInTransaction((app) => {
		const owner = e.auth.id;
		const year = e.auth.getString('year');
		if (app.findRecordsByFilter('students', 'owner = {:owner}', '', 1, 0, { owner }).length)
			throw new ApiError(
				409,
				'Votre compte est déjà lié à une fiche. Contactez l’administration pour la modifier.'
			);
		let profile;
		if (body.student_id) {
			profile = app.findRecordById('students', body.student_id);
			if (
				profile.getString('year') !== year ||
				profile.getString('owner') ||
				profile.getBool('draft') ||
				profile.getString('draft_of')
			)
				throw new ApiError(
					409,
					'Cette fiche n’est plus disponible. Choisissez votre fiche dans la liste.'
				);
		} else {
			if (!body.create_missing)
				throw new BadRequestError(
					'Choisissez votre fiche ou indiquez que vous ne figurez pas dans la liste.'
				);
			const key = name_key(body.first_name.trim(), body.last_name.trim());
			const matches = app.findRecordsByFilter(
				'students',
				'year = {:year} && draft = false && draft_of = ""',
				'',
				0,
				0,
				{ year }
			);
			if (
				matches.some(
					(record) =>
						name_key(record.getString('first_name'), record.getString('last_name')) === key
				)
			)
				throw new BadRequestError(
					'Une fiche porte déjà ce nom. Choisissez-la ou contactez l’administration pour distinguer les homonymes.'
				);
			profile = new Record(app.findCollectionByNameOrId('students'));
			profile.set('year', year);
			profile.set('first_name', body.first_name.trim());
			profile.set('last_name', body.last_name.trim());
			profile.set('draft', false);
			profile.set('is_latest', true);
		}
		profile.set('owner', owner);
		app.save(profile);
		profile_id = profile.id;
	});
	return e.json(200, { id: profile_id });
}
module.exports = { import_students, claim };

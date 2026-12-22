function isStudent(event) {
	return event.auth && event.auth.collection().name === 'student_accounts';
}

function content(event, creating) {
	if (!isStudent(event)) return event.next();
	const record = event.record;
	const year = event.auth.getString('year');
	if (
		record.collection().name === 'students' &&
		(record.getString('headshot') !== (creating ? '' : record.original().getString('headshot')) ||
			record.getUnsavedFiles('headshot').length > 0)
	) {
		throw new ForbiddenError('Les portraits sont gérés par l’administration.');
	}
	if (
		!creating &&
		(record.original().getString('owner') !== event.auth.id ||
			record.getString('owner') !== event.auth.id ||
			record.getString('year') !== year)
	) {
		throw new ForbiddenError('La propriété et l’année ne peuvent pas être modifiées.');
	}
	if (creating) {
		record.set('owner', event.auth.id);
		record.set('year', year);
	}
	// Direct records: students never create draft copies or control publication.
	record.set('draft', creating ? false : record.original().getBool('draft'));
	record.set('is_latest', true);
	record.set('draft_of', '');
	if (record.collection().name === 'projects') {
		const profile = event.app.findRecordsByFilter('students', 'owner = {:owner}', '', 1, 0, {
			owner: event.auth.id
		})[0];
		if (!profile) throw new BadRequestError('Créez votre fiche avant un projet.');
		const ids = record.getStringSlice('students');
		if (!ids.includes(profile.id)) ids.push(profile.id);
		for (const id of ids) {
			const contributor = event.app.findRecordById('students', id);
			if (contributor.getString('year') !== year)
				throw new BadRequestError('Choisissez des personnes de votre année.');
		}
		record.set('students', ids);
	}
	return event.next();
}

function editor(event) {
	if (!event.auth || event.auth.collection().name !== 'editors' || !event.auth.getBool('verified'))
		throw new ForbiddenError();
	event.response.header().set('Cache-Control', 'private, no-store');
}

function edition(app, year) {
	return app.findRecordsByFilter('annuel_editions', 'year = {:year}', '', 1, 0, { year })[0];
}

module.exports = { content, editor, edition };

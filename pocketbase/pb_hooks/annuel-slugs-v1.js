// Versioned: also used by the migration. Keep assigned URLs stable on edits.
function normalize(value) {
	return String(value || '')
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/œ/g, 'oe')
		.replace(/æ/g, 'ae')
		.replace(/ß/g, 'ss')
		.replace(/['’ʼ`´]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 150)
		.replace(/-+$/g, '');
}

function assign(record, app) {
	// Older migrations may seed records before the slug field is installed.
	if (!record.collection().fields.getByName('slug')) return;
	const collection = record.collection().name;
	const original = record.original().getString('slug');
	const title =
		collection === 'projects'
			? record.getString('name')
			: record.getString('first_name') + ' ' + record.getString('last_name');
	const base = original || normalize(title) || (collection === 'projects' ? 'projet' : 'finissant');
	let slug = base;
	let suffix = 2;
	// Reserve legacy record IDs as well, so an existing ID URL cannot resolve
	// to a different record whose title happens to look like that ID.
	while (
		app.findRecordsByFilter(
			collection,
			'year = {:year} && id != {:id} && (slug = {:slug} || id = {:slug})',
			'',
			1,
			0,
			{ year: record.getString('year'), id: record.id, slug }
		).length
	) {
		slug = base + '-' + suffix++;
	}
	record.set('slug', slug);
}

function persist(event) {
	// Serialize allocation and persistence in the same write transaction, so
	// simultaneous submissions with the same title receive distinct suffixes.
	event.app.runInTransaction((app) => {
		event.app = app;
		assign(event.record, app);
		event.next();
	});
}

module.exports = { normalize, assign, persist };

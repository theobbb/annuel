onRecordCreate(
	(event) => {
		require(__hooks + '/annuel-search-v1.js').update(event.record);
		event.next();
	},
	'projects',
	'students'
);

onRecordUpdate(
	(event) => {
		require(__hooks + '/annuel-search-v1.js').update(event.record);
		event.next();
	},
	'projects',
	'students'
);

routerAdd('GET', '/api/annuel/search', (event) =>
	require(__hooks + '/annuel-search-v2.js').search(event)
);

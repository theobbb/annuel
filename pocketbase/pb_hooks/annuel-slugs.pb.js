onRecordCreate(
	(event) => {
		require(__hooks + '/annuel-slugs-v1.js').persist(event);
	},
	'projects',
	'students'
);

onRecordUpdate(
	(event) => {
		require(__hooks + '/annuel-slugs-v1.js').persist(event);
	},
	'projects',
	'students'
);

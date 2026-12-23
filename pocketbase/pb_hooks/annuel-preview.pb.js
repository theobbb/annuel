routerUse((e) => {
	const token = $os.getenv('ANNUEL_PREVIEW_TOKEN');
	const preview =
		e.request.method === 'GET' &&
		token !== '' &&
		e.request.header.get('X-Annuel-Preview') === token;
	// Only this middleware can establish the marker used by collection read rules.
	e.request.header.del('X-Annuel-Preview-Read');
	if (preview) e.request.header.set('X-Annuel-Preview-Read', '1');
	e.requestInfo().headers['x_annuel_preview_read'] = preview ? '1' : '';
	if (preview) {
		e.response.header().set('Cache-Control', 'private, no-store');
		e.response.header().set('X-Robots-Tag', 'noindex');
	}
	e.next();
});

import { json } from '@sveltejs/kit';
import { load_search } from '$lib/server/search';
import { read_search } from '$lib/utils/search-state';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, fetch, request }) => {
	const { response, status } = await load_search(read_search(url), fetch, request.signal);
	return json(response, {
		status,
		headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
	});
};

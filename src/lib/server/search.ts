import { getRequestEvent } from '$app/server';
import { env } from '$env/dynamic/private';
import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
import { empty_search, type SearchParams, type SearchResponse } from '$lib/utils/search-state';
import type { SearchResults } from '$lib/types/search';

export async function load_search(
	params: SearchParams,
	fetcher: typeof fetch,
	signal: AbortSignal
): Promise<{ response: SearchResponse; status: number }> {
	const empty = empty_search(params.q);
	if (!params.q) return { response: { results: empty, search_error: null }, status: 200 };
	if (params.q.length > 200)
		return {
			response: { results: empty, search_error: 'La recherche est limitée à 200 caractères.' },
			status: 400
		};
	const endpoint = new URL('/api/annuel/search', PUBLIC_POCKETBASE_URL);
	for (const [key, value] of Object.entries(params))
		if (value) endpoint.searchParams.set(key, String(value));
	try {
		const result = await fetcher(endpoint, {
			headers: getRequestEvent().locals.preview
				? { 'X-Annuel-Preview': env.ANNUEL_PREVIEW_TOKEN! }
				: {},
			signal: AbortSignal.any([signal, AbortSignal.timeout(8000)])
		});
		if (result.status === 400)
			return {
				response: {
					results: empty,
					search_error: 'Vérifiez l’année et utilisez au maximum 200 caractères et 12 mots.'
				},
				status: 400
			};
		if (!result.ok) throw new Error(`Search endpoint returned ${result.status}`);
		const results = (await result.json()) as SearchResults;
		if (
			!results.students ||
			!Array.isArray(results.students.items) ||
			!Array.isArray(results.items)
		)
			throw new Error('Invalid search response');
		return { response: { results, search_error: null }, status: 200 };
	} catch (cause) {
		if (!signal.aborted)
			console.error(
				'Search is unavailable:',
				cause instanceof Error ? cause.message : 'Request failed'
			);
		return {
			response: {
				results: empty,
				search_error:
					'La recherche est momentanément indisponible. Réessayez dans quelques instants.'
			},
			status: 503
		};
	}
}

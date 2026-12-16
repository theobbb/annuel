import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
import type { ProgramStatsRecord } from '$lib/pocketbase.types';
import type { SearchResults } from '$lib/types/search';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, fetch, request, depends }) => {
	depends('annuel:search');
	const program_stats = new Map<string, ProgramStatsRecord>();
	const query = (url.searchParams.get('q') || '').trim();
	const empty: SearchResults = {
		query,
		page: 1,
		perPage: 20,
		totalItems: 0,
		totalPages: 0,
		items: []
	};
	if (!query) return { program_stats, results: empty, search_error: null };
	if (query.length > 200) {
		return {
			program_stats,
			results: empty,
			search_error: 'La recherche est limitée à 200 caractères.'
		};
	}
	const endpoint = new URL('/api/annuel/search', PUBLIC_POCKETBASE_URL);
	endpoint.searchParams.set('q', query);
	endpoint.searchParams.set('page', url.searchParams.get('page') || '1');
	try {
		const response = await fetch(endpoint, {
			signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)])
		});
		if (!response.ok) {
			if (response.status === 400) {
				return {
					program_stats,
					results: empty,
					search_error: 'Utilisez au maximum 200 caractères et 12 mots.'
				};
			}
			throw new Error(`Search endpoint returned ${response.status}`);
		}
		return { program_stats, results: (await response.json()) as SearchResults, search_error: null };
	} catch (cause) {
		console.error(
			'Search is unavailable:',
			cause instanceof Error ? cause.message : 'Request failed'
		);
		return {
			program_stats,
			results: empty,
			search_error: 'La recherche est momentanément indisponible. Réessayez dans quelques instants.'
		};
	}
};

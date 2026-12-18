import type { SearchResults } from '$lib/types/search';

export type SearchParams = { q: string; annee: string; page: number; student_page: number };
export type SearchResponse = { results: SearchResults; search_error: string | null };
export type DrawerHistory = {
	id: string;
	params: SearchParams;
	origin: string;
	backgroundX: number;
	backgroundY: number;
	scroll: number;
	pushed: boolean;
};

const keys = ['q', 'annee', 'page', 'student_page'] as const;
export function read_search(url: URL, prefix = ''): SearchParams {
	const number = (key: string) => {
		const value = Number(url.searchParams.get(prefix + key) || 1);
		return Number.isSafeInteger(value) && value > 0 ? value : 1;
	};
	return {
		q: (url.searchParams.get(prefix + 'q') || '').trim(),
		annee: url.searchParams.get(prefix + 'annee') || '',
		page: number('page'),
		student_page: number('student_page')
	};
}

export function search_api_url(params: SearchParams, origin = 'http://localhost'): URL {
	const url = new URL('/api/recherche', origin);
	write_search(url, params);
	return url;
}

function write_search(url: URL, params: SearchParams, prefix = '') {
	for (const key of keys) {
		const value = params[key];
		if (!value || ((key === 'page' || key === 'student_page') && value === 1))
			url.searchParams.delete(prefix + key);
		else url.searchParams.set(prefix + key, String(value));
	}
}

export function drawer_url(origin: string, params: SearchParams): URL {
	const url = new URL(origin);
	url.searchParams.set('recherche', '1');
	write_search(url, params, 'recherche_');
	return url;
}

export function drawer_origin(url: URL): string {
	const clean = new URL(url);
	clean.searchParams.delete('recherche');
	for (const key of keys) clean.searchParams.delete('recherche_' + key);
	return clean.href;
}

export function search_key(params: SearchParams) {
	return JSON.stringify([params.q.trim(), params.annee, params.page, params.student_page]);
}

export function empty_search(query = ''): SearchResults {
	return {
		query,
		page: 1,
		perPage: 20,
		totalItems: 0,
		totalPages: 0,
		items: [],
		students: { page: 1, perPage: 6, totalItems: 0, totalPages: 0, items: [] }
	};
}

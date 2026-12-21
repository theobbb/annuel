import { error, redirect } from '@sveltejs/kit';
import { ClientResponseError, type RecordListOptions } from 'pocketbase';
import { pocketbase } from '$lib/pocketbase';

export async function route_record<T extends { id: string; slug?: string }>(
	collection: 'projects' | 'students',
	year: string,
	value: string,
	url: URL,
	options: RecordListOptions
): Promise<T> {
	let record: T;
	try {
		record = await pocketbase
			.collection(collection)
			.getFirstListItem<T>(
				pocketbase.filter('year = {:year} && (slug = {:value} || id = {:value})', { year, value }),
				options
			);
	} catch (cause) {
		if (cause instanceof ClientResponseError && cause.status === 404) error(404, 'Introuvable');
		throw cause;
	}
	if (record.slug && value !== record.slug) {
		const canonical = new URL(url);
		canonical.pathname = `/${year}/${collection === 'projects' ? 'projets' : 'finissant-es'}/${record.slug}`;
		redirect(308, canonical.pathname + canonical.search);
	}
	return record;
}

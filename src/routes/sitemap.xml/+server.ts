import { pocketbase } from '$lib/pocketbase';
import { SITE_ORIGIN } from '$lib/seo';
import { create_public_cache } from '$lib/server/public-cache';
import type { RequestHandler } from './$types';

const cached = create_public_cache(5 * 60_000, 1);
const xml = (value: string) =>
	value.replace(
		/[<>&"']/g,
		(char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!
	);

export const GET: RequestHandler = async ({ setHeaders, locals }) => {
	if (locals.preview) return new Response(null, { status: 404 });
	const body = await cached('sitemap', async () => {
		// Use public API rules, with explicit publication filters; never an admin client.
		const [years, projects, students] = await Promise.all([
			pocketbase
				.collection('years')
				.getFullList({ filter: 'draft = false', fields: 'id', requestKey: null }),
			pocketbase.collection('projects').getFullList({
				filter: 'draft = false && year.draft = false',
				fields: 'id,slug,year',
				requestKey: null
			}),
			pocketbase.collection('students').getFullList({
				filter: 'draft = false && year.draft = false',
				fields: 'id,slug,year',
				requestKey: null
			})
		]);
		const published = new Set(years.map((year) => year.id));
		const paths = ['/archives', '/credits'];
		for (const year of years)
			paths.push(
				`/${year.id}`,
				`/${year.id}/projets`,
				`/${year.id}/finissant-es`,
				`/${year.id}/programmes`
			);
		for (const [records, section] of [
			[projects, 'projets'],
			[students, 'finissant-es']
		] as const) {
			for (const record of records) {
				if (published.has(record.year))
					paths.push(`/${record.year}/${section}/${record.slug || record.id}`);
			}
		}
		return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${xml(new URL(path, SITE_ORIGIN).href)}</loc></url>`).join('')}</urlset>`;
	});
	setHeaders({
		'Content-Type': 'application/xml; charset=utf-8',
		'Cache-Control': 'public, max-age=300'
	});
	return new Response(body);
};

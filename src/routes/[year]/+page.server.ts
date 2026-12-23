import { public_data } from '$lib/server/catalog';
import type { ProjectsRecord, StudentsRecord, SponsorsRecord } from '$lib/pocketbase.types';

export async function load({ params, locals }) {
	const { pocketbase } = locals;
	const year = params.year;
	return public_data('home:' + year, async () => {
		const [projects, students, sponsors] = await Promise.all([
			pocketbase.collection('projects').getFullList<ProjectsRecord>({
				filter: pocketbase.filter('year = {:year} && draft = false', { year }),
				fields: 'id,slug,name',
				sort: 'name'
			}),
			pocketbase.collection('students').getFullList<StudentsRecord>({
				filter: pocketbase.filter('year = {:year} && draft = false', { year }),
				sort: 'last_name',
				fields: 'id,slug,first_name,last_name'
			}),
			public_data('sponsors:' + year, () =>
				pocketbase
					.collection('sponsors')
					.getFullList<SponsorsRecord>({
						filter: pocketbase.filter('year = {:year}', { year }),
						sort: 'sort_order',
						fields: 'id,name,size,logo,url'
					})
			)
		]);
		return { projects, students, sponsors };
	});
}

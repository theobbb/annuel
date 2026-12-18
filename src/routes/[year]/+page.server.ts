import { pocketbase } from '$lib/pocketbase';
import { public_data } from '$lib/server/catalog';
import type {
	ProjectsRecord,
	StudentsRecord,
	MembersRecord,
	MemberRolesRecord,
	SponsorsRecord
} from '$lib/pocketbase.types';

export async function load({ params }) {
	const year = params.year;
	return public_data('home:' + year, async () => {
		const [projects, students, members, member_roles, sponsors] = await Promise.all([
			pocketbase.collection('projects').getFullList<ProjectsRecord>({
				filter: pocketbase.filter('year = {:year} && draft = false', { year }),
				fields: 'id,name',
				sort: 'name'
			}),
			pocketbase.collection('students').getFullList<StudentsRecord>({
				filter: pocketbase.filter('year = {:year} && draft = false', { year }),
				sort: 'last_name',
				fields: 'id,first_name,last_name'
			}),
			pocketbase.collection('members').getFullList<MembersRecord>({
				sort: 'name',
				filter: pocketbase.filter('year = {:year}', { year }),
				expand: 'student',
				fields:
					'id,name,role,expand.student.id,expand.student.first_name,expand.student.last_name,expand.student.headshot'
			}),
			public_data('member-roles', () =>
				pocketbase
					.collection('member_roles')
					.getFullList<MemberRolesRecord>({ sort: 'sort_order', fields: 'id,name' })
			),
			public_data('sponsors', () =>
				pocketbase
					.collection('sponsors')
					.getFullList<SponsorsRecord>({ sort: 'sort_order', fields: 'id,name,size,logo,url' })
			)
		]);
		return { projects, students, members, member_roles, sponsors };
	});
}

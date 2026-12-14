import { pocketbase } from '$lib/pocketbase';
import type { MembersRecord, MemberRolesRecord, SponsorsRecord } from '$lib/pocketbase.types';

export async function load({ params }) {
	const [projects, students, members, member_roles, sponsors] = await Promise.all([
		pocketbase.collection('projects').getFullList({
			filter: `year = "${params.year}" && draft = false`,
			expand: 'students',
			fields:
				'files, id, name, thumbnail, files, students, expand.students.id, expand.students.first_name, expand.students.last_name, expand.students.program, meta_files',
			requestKey: `projects-${params.year}`,
			sort: 'name'
		}),
		pocketbase.collection('students').getFullList({
			filter: `year = "${params.year}" && draft = false`,
			sort: 'last_name',
			fields: 'id,first_name,last_name,pronouns,program,headshot'
		}),
		pocketbase.collection('members').getFullList<MembersRecord>({
			sort: 'name',
			filter: `year = "${params.year}"`,
			expand: 'student',
			fields: 'id,name,role,expand'
		}),
		pocketbase
			.collection('member_roles')
			.getFullList<MemberRolesRecord>({ sort: 'sort_order', fields: 'id,name' }),
		pocketbase
			.collection('sponsors')
			.getFullList<SponsorsRecord>({ sort: 'sort_order', fields: 'id,name,size,logo,url' })
	]);

	/*pocketbase.collection('students').getFullList<SponsorsRecord>({
			sort: 'last_name',
			filter: `year = "${params.year}"`,
			fields: 'headshot,id'
		})*/

	return { projects, students, members, member_roles, sponsors };
}

import { pocketbase } from '$lib/pocketbase';
import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
import { compact_project } from '$lib/server/catalog';
import { error } from '@sveltejs/kit';

export type ProjectsRecordExpanded = ProjectsRecord & {
	expand: {
		students: (StudentsRecord & {
			expand: {
				'projects(students)': (ProjectsRecord & {
					expand: {
						students: StudentsRecord[];
					};
				})[];
			};
		})[];
	};
};

export async function load({ params, locals }) {
	const related = 'expand.students.expand.projects(students)';
	const fields = [
		'id,name,description,students,background,foreground_white,thumbnail,files,meta_files,teacher,session,class',
		'expand.students.id,expand.students.first_name,expand.students.last_name,expand.students.program',
		...[
			'id',
			'name',
			'thumbnail',
			'files',
			'meta_files',
			'draft',
			'year',
			'students',
			'expand.students.id',
			'expand.students.first_name',
			'expand.students.last_name',
			'expand.students.program'
		].map((field) => related + '.' + field)
	].join(',');
	const [project, next] = await Promise.all([
		pocketbase.collection('projects').getOne<ProjectsRecordExpanded>(params.project, {
			filter: pocketbase.filter('year = {:year}', { year: params.year }),
			expand: 'students, students.projects(students).students',
			fields
		}),
		pocketbase.collection('projects').getList<ProjectsRecord>(1, 1, {
			filter: pocketbase.filter('draft = false && id != {:project} && year = {:year}', {
				project: params.project,
				year: params.year
			}),
			sort: '@random',
			fields: 'id',
			skipTotal: true
		})
	]);
	if (!project) error(404);
	if (project.background) locals.background = project.background;
	locals.foreground_white = Boolean(project.foreground_white);
	for (const student of project.expand?.students ?? []) {
		const relatedProjects = student.expand?.['projects(students)'];
		if (relatedProjects)
			student.expand['projects(students)'] = relatedProjects.map(compact_project);
	}
	const next_random_id = next.items[0]?.id;

	return { project, next_random_id };
}

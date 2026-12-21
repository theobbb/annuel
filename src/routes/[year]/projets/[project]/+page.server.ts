import { pocketbase } from '$lib/pocketbase';
import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
import { route_record } from '$lib/server/route-record';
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

export async function load({ params, locals, url }) {
	const related = 'expand.students.expand.projects(students)';
	const fields = [
		'id,slug,name,description,students,background,foreground_white,thumbnail,files,meta_files,teacher,session,class',
		'expand.students.id,expand.students.slug,expand.students.year,expand.students.first_name,expand.students.last_name,expand.students.program',
		...[
			'id',
			'slug',
			'name',
			'thumbnail',
			'files',
			'meta_files',
			'draft',
			'year',
			'students',
			'expand.students.id',
			'expand.students.slug',
			'expand.students.year',
			'expand.students.first_name',
			'expand.students.last_name',
			'expand.students.program'
		].map((field) => related + '.' + field)
	].join(',');
	const [project, next] = await Promise.all([
		route_record<ProjectsRecordExpanded>('projects', params.year, params.project, url, {
			expand: 'students, students.projects(students).students',
			fields
		}),
		pocketbase.collection('projects').getList<ProjectsRecord>(1, 1, {
			filter: pocketbase.filter(
				'draft = false && id != {:project} && slug != {:project} && year = {:year}',
				{
					project: params.project,
					year: params.year
				}
			),
			sort: '@random',
			fields: 'id,slug',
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
	const next_random_slug = next.items[0]?.slug;

	return { project, next_random_slug };
}

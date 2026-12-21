import { route_record } from '$lib/server/route-record';
import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';

import { compact_project, project_card_fields } from '$lib/server/catalog';
import { error } from '@sveltejs/kit';

export type Student = StudentsRecord & {
	expand: {
		'projects(students)': (ProjectsRecord & {
			expand: {
				students: StudentsRecord[];
			};
		})[];
	};
};

export async function load({ params, url }) {
	const record = await route_record<Student>('students', params.year, params.student, url, {
		expand: 'projects(students).students',
		fields: [
			'id,slug,first_name,last_name,pronouns,headshot,program,email,socials,sort_projects,description,year',
			...project_card_fields.split(',').map((field) => 'expand.projects(students).' + field)
		].join(',')
	});
	if (!record) error(404);
	const { expand, ...student } = record;
	const projects = (expand?.['projects(students)'] ?? []).map(compact_project);

	// 1. Normalize sort_projects into an array regardless of input type
	let sortArray: string[] = [];

	if (Array.isArray(student.sort_projects)) {
		sortArray = student.sort_projects;
	} else if (typeof student.sort_projects === 'string' && student.sort_projects.trim() !== '') {
		// Handle comma-separated string: "id1,id2,id3" -> ["id1", "id2", "id3"]
		sortArray = student.sort_projects.split(',').map((id) => id.trim());
	}

	// 2. Only proceed if we have a valid list to sort by
	if (sortArray.length > 0) {
		const sortMap = new Map(sortArray.map((id, index) => [id, index]));

		projects.sort((a, b) => {
			// Unspecified items get -1 to appear first
			const aIdx = sortMap.has(a.id) ? sortMap.get(a.id)! : -1;
			const bIdx = sortMap.has(b.id) ? sortMap.get(b.id)! : -1;

			return aIdx - bIdx;
		});
	}

	return { student, projects };
}

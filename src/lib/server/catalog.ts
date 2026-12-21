import { dev } from '$app/environment';
import { pocketbase } from '$lib/pocketbase';
import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
import { get_media_type } from '$lib/utils/media-type';
import { create_public_cache } from './public-cache';

// Keep CMS edits immediate during development; production public lists refresh in 30s.
export const public_data = create_public_cache(dev ? 0 : 30_000);
export const project_card_fields =
	'id,slug,name,thumbnail,files,meta_files,students,year,expand.students.id,expand.students.slug,expand.students.first_name,expand.students.last_name,expand.students.program,expand.students.year';
export type ProjectCard = ProjectsRecord & { expand: { students: StudentsRecord[] } };

// Cards need at most four still images, never captions, upload progress or video metadata.
export function compact_project<T extends ProjectsRecord>(project: T): T {
	const metadata = project.meta_files as
		Record<number, { mux_upload_id?: string }> | null | undefined;
	const images = (project.files ?? [])
		.filter((file, index) => get_media_type(file) === 'image' && !metadata?.[index]?.mux_upload_id)
		.slice(0, 4);
	return {
		...project,
		files: images.length ? images : (project.files ?? []).slice(0, 1),
		meta_files: images.length ? [] : [{ mux_upload_id: metadata?.[0]?.mux_upload_id }]
	};
}

export function project_catalog(year: string) {
	return public_data('projects:' + year, async () => {
		const projects = await pocketbase.collection('projects').getFullList<ProjectCard>({
			filter: pocketbase.filter('year = {:year} && draft = false', { year }),
			expand: 'students',
			fields: project_card_fields
		});
		return projects.map(compact_project);
	});
}

export function student_catalog(year: string) {
	return public_data('students:' + year, () =>
		pocketbase.collection('students').getFullList<StudentsRecord>({
			filter: pocketbase.filter('year = {:year} && draft = false', { year }),
			sort: 'last_name',
			fields: 'id,slug,first_name,last_name,pronouns,program,headshot,year'
		})
	);
}

import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
import { project_catalog } from '$lib/server/catalog';

export type ProjectsRecordExpanded = ProjectsRecord & {
	expand: { students: StudentsRecord[] };
};

export async function load({ params }) {
	return { projects: await project_catalog(params.year) };
}

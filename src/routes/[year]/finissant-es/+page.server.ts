import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
import { student_catalog } from '$lib/server/catalog';

export type StudentsRecordExpanded = StudentsRecord & {
	expand: { 'projects(students)': ProjectsRecord[] };
};
export async function load({ params }) {
	return { students: await student_catalog(params.year) };
}

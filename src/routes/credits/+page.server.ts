import { pocketbase } from '$lib/pocketbase';
import { public_data } from '$lib/server/catalog';
import type { StudentsRecord } from '$lib/pocketbase.types';

export async function load() {
	const students = await public_data('credit-students', () =>
		pocketbase.collection('students').getFullList<StudentsRecord>({
			filter: pocketbase.filter('id = {:kev} || id = {:cesar}', {
				kev: 'n070prkt1g74t1i',
				cesar: '5pbynfcnme2flx6'
			}),
			fields: 'id,slug,year'
		})
	);
	return { credit_students: new Map(students.map((student) => [student.id, student])) };
}

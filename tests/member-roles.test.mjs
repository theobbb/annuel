import test from 'node:test';
import assert from 'node:assert/strict';
import { member_roles_by_student } from '../src/lib/utils/member-roles.ts';
import { shuffle_array } from '../src/lib/utils/shuffle.ts';

test('groups multiple roles, deduplicates labels and skips unlinked or missing roles', () => {
	const role = (student, name) => ({ student, expand: { role: { name } } });
	const result = member_roles_by_student([
		role('alice', ' Coordination '),
		role('alice', 'Design web'),
		role('alice', 'Coordination'),
		role('bob', 'Photographie'),
		role('', 'Équipe'),
		{ student: 'carole' },
		role('david', '')
	]);
	assert.deepEqual(
		[...result],
		[
			['alice', ['Coordination', 'Design web']],
			['bob', ['Photographie']]
		]
	);
	assert.equal(result.has('carole'), false);
});

test('student grid shuffle is repeatable with the shared seed and preserves alphabetical input', () => {
	const students = Array.from({ length: 20 }, (_, id) => ({ id }));
	const alphabetical = [...students];
	const grid = shuffle_array(students, 0.314159);
	assert.deepEqual(grid, shuffle_array(students, 0.314159));
	assert.notDeepEqual(grid, students);
	assert.notDeepEqual(grid, shuffle_array(students, 0.618034));
	assert.deepEqual(students, alphabetical);
	assert.deepEqual(
		[...grid].sort((a, b) => a.id - b.id),
		students
	);
});

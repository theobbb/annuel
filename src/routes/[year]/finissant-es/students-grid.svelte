<script lang="ts">
	import { page } from '$app/state';
	import Facecard from '$lib/ui/components/face-card.svelte';
	import Student from '$lib/ui/components/student.svelte';
	import type { StudentsRecord } from '$lib/pocketbase.types';
	import StudentCard from '$lib/ui/components/student/student-card.svelte';

	const { students }: { students: StudentsRecord[] } = $props();
</script>

<div class="grid grid-cols-3 gap-3 gap-y-5 md:grid-cols-5 xl:grid-cols-9">
	{#each students as student (student.id)}
		<StudentCard {student} />
		<!-- <div class="group/student relative">
			<div class="absolute -inset-2 group-hover/student:ring"></div>
			<a class="block w-full no-underline" href="/{page.params.year}/finissant-es/{student.slug || student.id}">
				<div class="relative aspect-2/3 w-full bg-placeholder">
					<Facecard {student} link={false} />
				</div>

				<div class="mt-1 min-h-8 leading-tight lg:mt-2">
					<Student {student} ref={false} no_link={true} />
				</div>
			</a>
		</div> -->
	{/each}
</div>

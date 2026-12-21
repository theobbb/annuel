<script lang="ts">
	import FaceCard from '../face-card.svelte';
	import { page } from '$app/state';
	import type { StudentsRecord } from '$lib/pocketbase.types';
	import Student from '../student.svelte';

	const {
		student,
		subtitle,
		year: custom_year
	}: { student: StudentsRecord; subtitle?: string; year?: string } = $props();

	const year = $derived(custom_year || page.params.year);
</script>

<div class="group/student relative h-full">
	<div class="absolute inset-0 group-hover/student:inset-ring"></div>
	<a
		class="block h-full w-full bg-black/5 p-2 no-underline shadow-sm"
		href="/{year}/finissant-es/{student.id}"
	>
		<div class="relative aspect-2/3 w-full bg-placeholder inset-shadow-sm">
			<FaceCard {student} link={false} />
		</div>

		<div class="mt-1 min-h-6 text-sm leading-tight text-black lg:mt-1.5">
			<Student {student} ref={false} no_link={true} />
			{#if subtitle}
				<div class=" text-muted">{subtitle}</div>
			{/if}
		</div>
	</a>
</div>

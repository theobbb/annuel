<script lang="ts">
	import { page } from '$app/state';
	import type { StudentsRecord } from '$lib/pocketbase.types';
	import Student from './student.svelte';

	const { students, year }: { students: StudentsRecord[]; year?: string } = $props();
</script>

<ul class="flex flex-col leading-tight">
	{#each students as student}
		<li>
			<Student {student} {year} />
		</li>
	{/each}
</ul>
<!-- {#if preview?.context_key == props_id && preview.student.id == student.id}
						<div
							class={[
								'relative translate-x-1/2',
								preview.anchor[0] == 'top' ? '' : '-translate-y-4'
							]}
						>
							<PreviewStudent student={preview.student} class="w-md" />
						</div>
					{/if} -->

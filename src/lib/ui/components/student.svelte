<script lang="ts">
	import { page } from '$app/state';
	import type { StudentsRecord } from '$lib/pocketbase.types';

	const {
		student,
		reverse = false,
		ref = true,
		no_link = false,
		year: custom_year
	}: {
		student: StudentsRecord;
		reverse?: boolean;
		ref?: boolean;
		no_link?: boolean;
		year?: string;
	} = $props();

	const year = $derived(custom_year || student.year || page.params.year);
</script>

{#snippet content()}
	{#if reverse}
		<span class="group-hover/student:underline-">{student.last_name}, {student.first_name}</span>
	{:else}
		<span class="gap-1 leading-tight">
			<!-- {#if ref}<span class="no-underline">—</span>{/if} -->
			<span class="group-hover/student:underline-">
				{student.first_name}
				{student.last_name}
			</span>
		</span>
	{/if}
{/snippet}

{#if no_link}
	<div class="relative z-10 w-fit not-last:pb-0.5">
		{@render content()}
	</div>
{:else}
	<a
		href="/{year}/finissant-es/{student.slug || student.id}"
		class="group/student pointer-events-auto relative z-10 w-fit whitespace-nowrap not-last:pb-0.5"
	>
		<span class="opacity-70">[</span> <span class="whitespace-normal">{@render content()}</span
		> <span class="opacity-70">]</span>
	</a>
{/if}

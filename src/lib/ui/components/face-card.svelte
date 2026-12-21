<script lang="ts">
	import { page } from '$app/state';
	import type { ProgramsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import ArrowHover from '$lib/ui/components/arrow-hover.svelte';
	import ProgramCode from '$lib/ui/components/program-code.svelte';
	import type { RecordModel } from 'pocketbase';
	import Image from './media/image.svelte';

	const {
		student,
		link = true,
		show_overlays = true,
		year: custom_year
	}: {
		student?: StudentsRecord | null | undefined;
		link?: boolean;
		show_overlays?: boolean;
		year?: string;
	} = $props();

	const program: ProgramsRecord | null | undefined = $derived(
		student ? page.data.program_map.get(student.program || '') : null
	);

	const year = $derived(
		page.data.years.find(
			(year) => year.id === (custom_year || student?.year || page.params.year)
		) ?? page.data.year
	);
	const member_roles = $derived(
		student && (!custom_year || custom_year === page.params.year)
			? (page.data.member_roles_by_student?.get(student.id) ?? [])
			: []
	);
</script>

<!-- <div class=" aspect-2/3 bg-placeholder"></div> -->

<div class="group group/card @container relative flex aspect-2/3 h-full w-full overflow-hidden">
	<div class="inset-0 h-full w-full inset-ring">
		<Image
			collection={student?.headshot ? 'students' : 'years'}
			record_id={student?.headshot ? student.id : year?.id}
			filename={student?.headshot ? student.headshot : year?.wall}
			sizes={page.params.student ? '800x0' : '400x0'}
			alt={student?.headshot ? `Portrait de ${student.first_name} ${student.last_name}` : ''}
			loading={page.params.student ? 'eager' : 'lazy'}
			width="400"
			height="600"
			reveal
			class="h-full object-cover"
		/>
		<!-- {#if link}
			<ArrowHover />
		{/if} -->
	</div>
	{#if link}
		<a
			href="/{custom_year || student?.year || page.params.year}/finissant-es/{student?.slug ||
				student?.id}"
			class="absolute inset-0"
			aria-label="page {student?.first_name} {student?.last_name}"
		></a>
	{/if}

	{#if show_overlays && member_roles.length}
		<div
			class="pointer-events-none absolute bottom-0 left-0 z-5 bg-black/80 px-1.5 py-0.5 text-xs leading-tight tracking-wide text-white uppercase"
		>
			<span class="sr-only">Équipe de l’Annuel {page.params.year} : </span>
			{member_roles.join(' · ')}
		</div>
	{/if}

	{#if show_overlays && program}
		<div class="pointer-events-none"><ProgramCode {program} /></div>
	{/if}
</div>

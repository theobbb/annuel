<script lang="ts">
	import { page } from '$app/state';
	import Facecard from '$lib/ui/components/face-card.svelte';
	import Header from '$lib/ui/components/header.svelte';
	import ProjectRow from '$lib/ui/components/project/project-row.svelte';
	import RecordHeader from '$lib/ui/components/record/record-header.svelte';
	import Markdown from '$lib/ui/markdown.svelte';

	const { data } = $props();
	const { student, projects } = $derived(data);

	type Social = { name: string; url: string };
	const socials: Social[] = $derived((student.socials as Social[]) || []);

	const program = $derived(student.program ? page.data.program_map.get(student.program) : null);
	const program_type = $derived(program ? page.data.program_type_map.get(program.type) : null);
</script>

<Header title="{student.first_name} {student.last_name}" />
<div class="grid grid-cols-5 gap-4 text-sm">
	<div class="mt-32 space-y-8">
		{#if program}
			<div>
				<div class="text-eyebrow">Programme</div>
				<a
					class="block truncate pb-1"
					href="/{page.params.year}/finissant-es?programme={program.id}"
				>
					{program.name} ({program_type?.name})
				</a>
			</div>
		{/if}
		<div class={[' leading-snug text-balance sm:max-md:max-w-lg']}>
			<Markdown text={student.description || ''} />
		</div>
	</div>
	<div class="col-span-3 mx-auto mb-16 w-full max-w-64">
		<Facecard {student} link={false} />
	</div>
	<div class="mt-16 space-y-3">
		{#if student.email}
			<div>
				<div class="text-eyebrow">Courriel</div>
				<a class="block truncate pb-1" href="mailto:{student.email}" target="_blank"
					>{student.email}</a
				>
			</div>
		{/if}
		{#each socials as social}
			<div>
				<div class="text-eyebrow">{social.name}</div>

				<a class="block truncate pb-1" href={social.url} target="_blank">{social.url}</a>
			</div>
		{/each}
	</div>
</div>

<!-- <div class="mx-auto mb-32 max-w-54">
	<Facecard {student} link={false} />
</div> -->
<!-- <RecordHeader
	back_href="/{page.params.year}/finissant-es"
	description={student.description || ''}
	title="{student.first_name} {student.last_name}"
>
	{#snippet aside()}
		<div class="mt-1.5 mb-16">
			<Facecard {student} link={false} />
		</div>
	{/snippet}
	<div class="leading-snug whitespace-nowrap">
		{#if student.email}
			<div><a href="mailto:{student.email}" target="_blank">Courriel</a></div>
		{/if}
		{#each socials as social}
			<div><a href={social.url} target="_blank">{social.name}</a></div>
		{/each}
	</div>
</RecordHeader> -->

<!-- <div class="mb-4">
	Projets <sup>{projects?.length}</sup>
</div> -->

<div class="ml-64- mt-32 mb-24 grid grid-cols-5 gap-4 text-sm leading-tight">
	<!-- <div class="mr-4">
		<div class=" space-y-3">
			{#if program}
				<div>
					<div class="text-eyebrow">Programme</div>
					<a
						class="block truncate pb-1"
						href="/{page.params.year}/finissant-es?programme={program.id}"
					>
						{program.name} ({program_type?.name})
					</a>
				</div>
			{/if}
			{#if student.email}
				<div>
					<div class="text-eyebrow">Courriel</div>
					<a class="block truncate pb-1" href="mailto:{student.email}" target="_blank"
						>{student.email}</a
					>
				</div>
			{/if}
			{#each socials as social}
				<div>
					<div class="text-eyebrow">{social.name}</div>

					<a class="block truncate pb-1" href={social.url} target="_blank">{social.url}</a>
				</div>
			{/each}
		</div>
		<div class={[' mt-16 leading-snug text-balance sm:max-md:max-w-lg']}>
			<Markdown text={student.description || ''} />
		</div>
	</div> -->
	<div class="col-span-3 col-start-2 mr-[-25%]">
		{#each projects as project}
			<ProjectRow {project} students={project.expand.students} />
		{/each}
	</div>
</div>

<svelte:head>
	<title
		>{student.first_name}
		{student.last_name} — Annuel {page.params.year}
	</title>
	<meta name="description" content={student.description} />
</svelte:head>

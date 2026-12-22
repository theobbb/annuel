<script lang="ts">
	import { page } from '$app/state';
	import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import { get_media_type } from '$lib/utils/media-type';
	import Students from '../students.svelte';
	import Image from '../media/image.svelte';

	const {
		project,
		students,
		reverse = false,
		max = 4
	}: {
		project: ProjectsRecord;
		students: StudentsRecord[];
		reverse?: boolean;
		max?: number;
	} = $props();

	const files = $derived.by(() => {
		const arr = project.files
			?.filter(
				(f, i) => get_media_type(f) == 'image' && !Boolean(project.meta_files?.[i]?.mux_upload_id)
			)
			?.slice(0, max);
		if (!arr?.length) {
			if (project.thumbnail) return [project.thumbnail];
		}
		return arr;
	});

	const n_files = $derived(files?.length || 0);
</script>

<div
	class={[
		'group py-gap- relative grid grid-cols-[repeat(calc(var(--max)+1),minmax(0,1fr))] flex-col gap-y-1.5 not-last:mb-8 sm:gap-4'
	]}
	style="--max: {max};"
>
	<div
		class={[
			'group/title justify-between text-sm text-balance max-md:row-start-2 max-md:mt-px max-md:flex max-md:gap-2 max-sm:col-span-full md:text-base',
			reverse ? 'col-start-[calc(var(--max)+1)] row-start-1' : ''
		]}
	>
		<div
			class="pointer-events-none relative block text-base leading-tight max-md:max-w-1/2 sm:-mt-1 md:text-lg lg:pr-6"
		>
			{project.name}
		</div>
		<div class="mt-0.5 text-muted max-md:text-right"><Students {students} /></div>
	</div>
	<div
		class="col-span-full grid grid-cols-3 gap-2 md:col-span-(--max) md:grid-cols-[repeat(calc(var(--max)),minmax(0,1fr))]"
	>
		{#each { length: max - n_files } as placeholder}
			<div class="aspect-4/5 bg-black/3 inset-ring inset-ring-black/10"></div>
		{/each}
		{#each files as file, i}
			<div class="nth-[n+4]:max-sm:hidden">
				<div class="aspect-4/5 bg-white ring inset-ring ring-black/10">
					<Image
						width="400"
						height="500"
						alt={project.name ?? ''}
						class="h-full w-full object-contain"
						record_id={project.id}
						filename={file}
						collection="projects"
						sizes="400x500"
					/>
				</div>
			</div>
		{/each}
		{#if files?.length == 0}
			<div class="aspect-4/5 inset-ring"></div>
		{/if}
	</div>
	<a
		class="peer absolute -inset-2 z-5 group-hover:ring"
		href="/{project.year || page.params.year}/projets/{project.slug || project.id}"
		aria-label="Voir le projet {project.name}"
	></a>
</div>

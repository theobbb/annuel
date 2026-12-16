<script lang="ts">
	import { page } from '$app/state';
	import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import { get_media_type } from '$lib/utils/media-type';
	import Students from '../students.svelte';
	import Image from '../media/image.svelte';

	const {
		project,
		students,
		reverse = false
	}: { project: ProjectsRecord; students: StudentsRecord[]; reverse?: boolean } = $props();

	const files = $derived.by(() => {
		const arr = project.files
			?.filter(
				(f, i) => get_media_type(f) == 'image' && !Boolean(project.meta_files?.[i]?.mux_upload_id)
			)
			?.slice(0, 4);
		if (!arr?.length) {
			if (project.thumbnail) return [project.thumbnail];
		}
		return arr;
	});

	const n_files = $derived(files?.length || 0);
</script>

<div class={['group py-gap- relative grid grid-cols-5 flex-col gap-y-2 not-last:mb-8 sm:gap-4']}>
	<div class={['group/title text-base text-balance', reverse ? 'col-start-5 row-start-1' : '']}>
		<div class="pointer-events-none relative -mt-1 block leading-tight lg:pr-6">
			{project.name}
		</div>
		<div class="mt-1 text-muted"><Students {students} /></div>
	</div>
	<div class="col-span-full grid grid-cols-4 gap-2 max-lg:my-gap lg:col-span-4">
		{#each { length: 4 - n_files } as placeholder}
			<div class="aspect-4/5 bg-black/3 inset-ring inset-ring-black/10"></div>
		{/each}
		{#each files as file, i}
			<div class="nth-[n+4]:max-sm:hidden">
				<div class="aspect-4/5 bg-white ring inset-ring ring-black/10">
					<Image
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
		href="/{page.params.year}/projets/{project.id}"
		aria-label="link to {project.name}"
	></a>
</div>

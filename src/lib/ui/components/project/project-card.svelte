<script lang="ts">
	import { page } from '$app/state';
	import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import ArrowHover from '$lib/ui/components/arrow-hover.svelte';
	import ProjectThumbnail from '$lib/ui/components/project/project-thumbnail.svelte';
	import Students from '../students.svelte';

	const { project, students }: { project: ProjectsRecord; students: StudentsRecord[] } = $props();

	const year = $derived(project.year || page.params.year);
</script>

<div class={['group/card relative h-full pb-6']}>
	<a
		class="peer absolute -inset-2 border not-group-hover/card:opacity-0 focus-visible:opacity-100"
		href="/{year}/projets/{project.slug || project.id}"
		aria-label="Voir le projet {project.name}"
	></a>
	<div class="flex flex-col">
		<div class=" pointer-events-none relative">
			<ProjectThumbnail {project} />
			<!-- <ArrowHover /> -->
		</div>

		<div class="mt-2 pr-4 leading-tight text-balance lg:mt-2.5">
			<div class="group-hover/card:underline- pointer-events-none">
				{project.name}
			</div>
		</div>
	</div>
	<div class="mt-1 text-muted lg:mt-1"><Students {students} /></div>
</div>

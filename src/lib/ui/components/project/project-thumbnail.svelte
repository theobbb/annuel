<script lang="ts">
	import type { ProjectsRecord } from '$lib/pocketbase.types';
	import { get_media_type } from '$lib/utils/media-type';
	import Image from '../media/image.svelte';

	const { project }: { project: ProjectsRecord } = $props();

	const filename = $derived.by(() => {
		if (project.thumbnail) return project.thumbnail;

		const image = project.files?.find(
			(f, i) => get_media_type(f) == 'image' && !Boolean(project.meta_files?.[i]?.mux_upload_id)
		);
		if (image) return image;

		return project.files?.find((f, i) => get_media_type(f));
	});
</script>

<div class="aspect-4/5 w-full inset-ring">
	{#if filename}
		<Image
			width="400"
			height="500"
			alt={project.name ?? ''}
			record_id={project.id}
			{filename}
			collection="projects"
			class="h-full w-full object-cover ring ring-black/10"
			sizes="400x500,800x1000"
			sizes_attr="@lg 20vw, @md 25vw, @sm 33vw, 50vw"
		/>
	{/if}
</div>

<script module>
	export type MetaFile = {
		caption: string;
		col_start: number;
		col_span: number;
		aspect_ratio?: number;
		mux_upload_id?: string;
		mux_playback_id?: string;
		is_uploading?: boolean;
		upload_progress?: number;
	};
	export const seed_meta_file = { caption: '', col_start: 2, col_span: 3 };
</script>

<script lang="ts">
	import type { FileNameString, ProjectsRecord } from '$lib/pocketbase.types';
	import Gif from '$lib/ui/components/media/gif.svelte';
	import Image from '$lib/ui/components/media/image.svelte';
	import Video from '$lib/ui/components/media/video.svelte';
	import { get_media_type } from '$lib/utils/media-type';
	import Media from './media.svelte';

	const {
		project,
		file,
		meta,
		index,
		onclick
	}: {
		project: ProjectsRecord;
		file: FileNameString;
		meta: MetaFile;
		index: number;
		onclick: (index: number) => void;
	} = $props();

	const col_start = $derived(meta?.col_start || 2);
	const col_span = $derived(meta?.col_span || 3);
	const mob_col_span = $derived(Math.min(col_span * 2, 5));

	// Calculate the exact VW (Viewport Width) percentage.
	// We divide the span by 5 (total grid columns) and multiply by 100.
	// e.g., 3 columns / 5 = 0.6 * 100 = 60vw
	const sizes_attr = $derived(
		`(min-width: 768px) ${Math.ceil((col_span / 5) * 100)}vw, ${Math.ceil((mob_col_span / 5) * 100)}vw`
	);

	const media_type = $derived(get_media_type(file));
</script>

<div
	style="--desktop-start: {col_start}; 
           --desktop-span: {col_span};
           --mobile-span: {mob_col_span};"
>
	<!-- <div class="-mt-3 mb-0.5">{index + 1}</div> -->
	<div
		class={[' inset-ring', !meta.mux_playback_id && 'cursor-zoom-in']}
		onclick={() => onclick?.(index)}
		role="button"
		tabindex={0}
		onkeydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				onclick(index);
			}
		}}
		aria-label="Agrandir le fichier {index}"
		style={meta.aspect_ratio ? `aspect-ratio: ${meta.aspect_ratio}` : ''}
	>
		<Media {project} {file} {meta} />
	</div>
	<!-- {#if meta.caption}
		<div class="mt-0.5 mb-2 text-sm leading-tight">{meta.caption}</div>
	{/if} -->
</div>

<style>
	div {
		/* Mobile First: default to 2 columns or custom span */
		/* We use span 1 as a fallback, or span the calculated mobileSpan */
		grid-column: span var(--mobile-span) / span var(--mobile-span);
	}

	@media (min-width: 768px) {
		/* md breakpoint */
		div {
			grid-column: var(--desktop-start) / span var(--desktop-span);
		}
	}
</style>

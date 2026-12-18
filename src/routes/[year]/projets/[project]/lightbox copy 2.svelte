<script module>
	export type LightboxItem = {
		file: FileNameString;
		meta: MetaFile;
		index: number;
	};
</script>

<script lang="ts">
	import type { MetaFile } from './file.svelte';
	import type { FileNameString, ProjectsRecord } from '$lib/pocketbase.types';
	import Image from '$lib/ui/components/media/image.svelte';
	import { get_media_type } from '$lib/utils/media-type';
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';
	import { goto } from '$app/navigation';
	import Media from './media.svelte';

	let {
		project,
		files
	}: {
		project: ProjectsRecord;
		files: LightboxItem[];
	} = $props();

	const index: number | null = $derived(Number(page.url.searchParams.get('media')) || null);

	const current_item = $derived(index !== null ? (files[index - 1] ?? null) : null);

	function close() {
		goto_file(null);
	}

	function goto_file(index: number | null) {
		const url = url_query_param(page.url.href, { media: index ? String(index) : null });
		goto(url, { noScroll: true });
	}

	function goto_prev_file() {
		if (!index) return;
		goto_file(index == 1 ? files.length : index - 1);
	}

	function goto_next_file() {
		if (!index) return;

		goto_file(index == files.length ? 1 : index + 1);
	}

	function on_backdrop_click(e: MouseEvent) {
		if (e.target === e.currentTarget) close();
	}

	function on_keydown(e: KeyboardEvent) {
		if (index === null) return;
		if (e.key === 'Escape') close();
		if (e.key === 'ArrowLeft') {
			e.stopPropagation();
			goto_prev_file();
		}
		if (e.key === 'ArrowRight') {
			e.stopPropagation();
			goto_next_file();
		}
	}

	// Scroll active thumbnail into view
	let strip = $state<HTMLElement>();
	$effect(() => {
		if (!strip || index === null) return;
		const thumb = strip.children[index] as HTMLElement | undefined;
		thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
	});
</script>

<svelte:window onkeydown={on_keydown} />

{#if current_item !== null}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="lightbox fixed inset-0 z-500 h-lvh"
		onclick={on_backdrop_click}
		role="dialog"
		aria-modal="true"
		aria-label="Aperçu du fichier {current_item.index + 1}"
		tabindex="0"
	>
		<div class="grid h-svh w-full grid-rows-[1fr_auto] gap-4 p-page-x">
			<!-- Close -->
			<div class="grid grid-cols-[8rem_1fr_8rem] gap-0! max-lg:grid-rows-[auto_1fr]">
				<div class=" w-fit- -mt-1.5 flex text-center text-sm tracking-widest select-none">
					<span>{current_item.index}</span>
					<span class="opacity-40">/</span>
					<span>{files.length}</span>
				</div>
				<div class="relative -mx-gap grid size-full grid-rows-[1fr_auto] max-lg:col-span-full">
					<!-- Media -->
					<div class="relative size-full">
						<div class="absolute inset-0 flex items-center justify-center">
							{#key index}
								<div
									class="overflow-hidden inset-ring"
									style="aspect-ratio: {current_item.meta?.aspect_ratio ?? 'auto'};
                							height: min(100%, calc(100vw / {current_item.meta?.aspect_ratio ?? 1}));
                							max-width: 100%;"
								>
									<Media {project} file={current_item.file} meta={current_item.meta} lightbox />
								</div>
							{/key}
						</div>
					</div>
					<!-- Caption -->
					<div>
						{#if current_item.meta.caption}
							<div class="col-span-full leading-snug max-lg:order-4 max-lg:mt-4 md:col-span-6">
								{current_item.meta.caption}
							</div>
						{/if}
					</div>
				</div>
				<div class="flex justify-end max-lg:col-start-3 max-lg:row-start-1">
					<button
						onclick={close}
						aria-label="Fermer"
						class="-mt-1.5 h-fit cursor-pointer text-sm uppercase hover:underline"
					>
						Fermer (x)
					</button>
				</div>
			</div>

			<!-- Thumbnail strip -->
			{#if files.length > 1}
				<div
					bind:this={strip}
					class="-mx-page-x flex scrollbar-none gap-1
				       overflow-x-auto px-page-x"
				>
					{#each files as item}
						{@const thumb_media = get_media_type(item.file)}
						<button
							onclick={() => goto_file(item.index)}
							aria-label="Fichier {item.index + 1}"
							class={[
								'overflow-hidden- relative shrink-0 cursor-pointer border-none bg-transparent p-1.5 transition-opacity duration-150 hover:inset-ring',
								item.index === index
									? 'opacity-100 inset-ring'
									: 'opacity-50 saturate-50 hover:opacity-70'
							]}
						>
							{#if item.meta.mux_playback_id}
								<div
									class="flex items-center justify-center overflow-hidden bg-placeholder"
									style="
										aspect-ratio: {item.meta?.aspect_ratio ?? 'auto'};
										height: min(4rem, calc(4rem / {item.meta?.aspect_ratio ?? 1}));
										max-width: 4rem;
									"
								>
									<span class="icon-[ri--play-line] text-base opacity-60"></span>
								</div>
							{:else if thumb_media === 'gif' || thumb_media === 'image'}
								<Image
									collection="projects"
									filename={item.file}
									record_id={project.id}
									class="size-16! object-contain! object-center!"
									sizes="80x80f"
								/>
							{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.lightbox {
		background: color-mix(in srgb, var(--color-background, #f5f5f0) 92%, transparent);
		backdrop-filter: blur(6px);
		animation: lb-in 0.18s ease both;
	}

	/* Hide scrollbar but keep scroll functionality */
	.scrollbar-none {
		scrollbar-width: none;
	}
	.scrollbar-none::-webkit-scrollbar {
		display: none;
	}

	/* @keyframes lb-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.animate-media-in {
		animation: media-in 0.22s ease both;
	}

	@keyframes media-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	} */
</style>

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
	import ImageLoader from '$lib/ui/components/media/image-loader.svelte';
	import { get_media_type } from '$lib/utils/media-type';
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';
	import { pushState, replaceState, afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import Media from './media.svelte';

	let {
		project,
		files
	}: {
		project: ProjectsRecord;
		files: LightboxItem[];
	} = $props();

	const index: number | null = $derived(
		page.state.lightboxIndex !== undefined
			? page.state.lightboxIndex
			: Number(page.url.searchParams.get('media')) || null
	);

	const current_item = $derived(index !== null ? (files[index - 1] ?? null) : null);

	afterNavigate(async () => {
		// Initial afterNavigate runs before the router finishes hydration.
		await tick();
		// A direct media URL also gets a single entry to return to the project.
		if (current_item && index !== null && !page.state.lightboxOpened) {
			const selected = index;
			const origin = url_query_param(window.location.href, { media: null });
			replaceState(origin, { ...page.state, lightboxIndex: null, lightboxOpened: false });
			pushState(url_query_param(origin, { media: String(selected) }), {
				...page.state,
				lightboxIndex: selected,
				lightboxOpened: true
			});
		}
	});

	function close() {
		if (page.state.lightboxOpened) history.back();
		else goto_file(null);
	}

	function goto_file(index: number | null) {
		const url = url_query_param(window.location.href, { media: index ? String(index) : null });
		replaceState(url, { ...page.state, lightboxIndex: index });
	}

	function goto_prev_file() {
		if (!index || files.length < 2) return;
		goto_file(index == 1 ? files.length : index - 1);
	}

	function goto_next_file() {
		if (!index || files.length < 2) return;

		goto_file(index == files.length ? 1 : index + 1);
	}

	const interactive =
		'a, button, input, select, textarea, video, audio, summary, [role="button"], [role="link"], [contenteditable], [class*="cursor-pointer"]';
	let pointer_type = '';
	function on_lightbox_click(event: MouseEvent) {
		if (event.defaultPrevented || event.button !== 0 || event.detail === 0) return;
		if (pointer_type !== 'mouse' || (event.target as Element).closest(interactive)) return;
		goto_next_file();
	}

	let track = $state<HTMLDivElement>();
	function align_track() {
		if (track && index !== null)
			track.scrollTo({ left: (index - 1) * track.clientWidth, behavior: 'instant' });
	}
	$effect(() => {
		if (track && index !== null) align_track();
	});

	function carousel(node: HTMLDivElement) {
		let timer: ReturnType<typeof setTimeout>;
		let destroyed = false;
		let touching = false;
		const settle = () => {
			clearTimeout(timer);
			if (touching || !node.clientWidth || index === null || !current_item) return;
			const selected = Math.round(node.scrollLeft / node.clientWidth) + 1;
			if (selected >= 1 && selected <= files.length && selected !== index) goto_file(selected);
		};
		const scroll = () => {
			clearTimeout(timer);
			timer = setTimeout(settle, 180);
		};
		const touch_start = () => {
			touching = true;
			clearTimeout(timer);
		};
		const touch_end = (event: TouchEvent) => {
			touching = event.touches.length > 0;
			if (!touching) scroll();
		};
		const wheel = (event: WheelEvent) => {
			if (!event.ctrlKey) event.preventDefault();
		};
		const observer = new ResizeObserver(align_track);
		observer.observe(node);
		node.addEventListener('touchstart', touch_start, { passive: true });
		node.addEventListener('touchend', touch_end, { passive: true });
		node.addEventListener('touchcancel', touch_end, { passive: true });
		node.addEventListener('scroll', scroll, { passive: true });
		node.addEventListener('scrollend', settle);
		node.addEventListener('wheel', wheel, { passive: false });
		void tick().then(() => {
			if (!destroyed) align_track();
		});
		return {
			destroy() {
				destroyed = true;
				clearTimeout(timer);
				observer.disconnect();
				node.removeEventListener('touchstart', touch_start);
				node.removeEventListener('touchend', touch_end);
				node.removeEventListener('touchcancel', touch_end);
				node.removeEventListener('scroll', scroll);
				node.removeEventListener('scrollend', settle);
				node.removeEventListener('wheel', wheel);
			}
		};
	}

	function focus_dialog(node: HTMLDivElement) {
		const previous = document.activeElement as HTMLElement | null;
		const focusable = () =>
			Array.from(
				node.querySelectorAll<HTMLElement>('button, a[href], video[controls], [tabindex="0"]')
			).filter((element) => !element.closest('[inert]') && element.getClientRects().length > 0);
		const focus_first = () => (focusable()[0] ?? node).focus({ preventScroll: true });
		const contain = (event: FocusEvent) => {
			if (!node.contains(event.target as Node)) focus_first();
		};
		const tab = (event: KeyboardEvent) => {
			if (event.key !== 'Tab') return;
			const elements = focusable();
			const first = elements[0] ?? node;
			const last = elements.at(-1) ?? node;
			if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
				event.preventDefault();
				last.focus();
			} else if (
				!event.shiftKey &&
				(document.activeElement === last || !node.contains(document.activeElement))
			) {
				event.preventDefault();
				first.focus();
			}
		};
		focus_first();
		document.addEventListener('focusin', contain);
		node.addEventListener('keydown', tab);
		return {
			destroy() {
				document.removeEventListener('focusin', contain);
				node.removeEventListener('keydown', tab);
				if (previous?.isConnected) previous.focus({ preventScroll: true });
			}
		};
	}

	function on_keydown(e: KeyboardEvent) {
		if (index === null) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			close();
		}
		if ((e.target as Element).closest('video, audio, input, textarea, select, [contenteditable]'))
			return;
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			e.stopPropagation();
			goto_prev_file();
		}
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			e.stopPropagation();
			goto_next_file();
		}
	}

	// Scroll active thumbnail into view
	let strip = $state<HTMLElement>();
	$effect(() => {
		if (!strip || index === null) return;
		const thumb = strip.children[index - 1] as HTMLElement | undefined;
		thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
	});
</script>

<svelte:window onkeydown={on_keydown} />

{#if current_item !== null}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		use:focus_dialog
		class="lightbox fixed inset-0 z-500 h-dvh"
		onpointerdown={(event) => (pointer_type = event.pointerType)}
		onclick={on_lightbox_click}
		role="dialog"
		aria-modal="true"
		aria-label="Aperçu du fichier {current_item.index}"
		tabindex="0"
	>
		<div class="grid h-full w-full grid-rows-[minmax(0,1fr)_auto_auto] gap-4 p-page-x">
			<div class="relative min-h-0">
				<div class="absolute top-0 left-0 z-20 w-32 text-sm tracking-widest select-none">
					<span>{current_item.index}</span>
					<span class="opacity-40">/</span>
					<span>{files.length}</span>
				</div>
				<button
					onclick={close}
					aria-label="Fermer"
					class="absolute top-0 right-0 z-20 w-32 cursor-pointer text-right text-sm uppercase hover:underline"
				>
					Fermer (x)
				</button>

				<!-- Native touch scrolling; controls remain outside the slide track. -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					bind:this={track}
					use:carousel
					class="-mx-page-x flex h-full touch-pan-x touch-pinch-zoom snap-x snap-mandatory scrollbar-none gap-[calc(var(--spacing-page-x)*2)] overflow-x-auto overflow-y-hidden overscroll-x-contain px-page-x"
					ondragstart={(event) => event.preventDefault()}
					onpointerdown={(event) => {
						if (event.pointerType === 'mouse' && !(event.target as Element).closest(interactive))
							event.preventDefault();
					}}
				>
					{#each files as item (item.file)}
						<div
							class="lightbox-stage [container-type:size] relative h-full w-full shrink-0 snap-center snap-always"
							style="--media-ratio: {item.meta?.aspect_ratio || 1}"
							aria-hidden={item.index !== index}
							inert={item.index !== index}
						>
							<div
								class="absolute left-1/2 -translate-x-1/2 overflow-hidden
									[&_img]:block [&_img]:size-full [&_img]:object-contain
									[&_video]:block [&_video]:size-full [&_video]:object-contain"
								style="top: var(--media-top); width: var(--media-width); aspect-ratio: var(--media-ratio);"
							>
								{#if !item.meta.mux_playback_id || item.index === index}
									<Media {project} file={item.file} meta={item.meta} lightbox />
								{:else}
									<ImageLoader
										class="size-full object-contain"
										src="https://image.mux.com/{item.meta.mux_playback_id}/thumbnail.jpg"
										alt=""
										loading="lazy"
									/>
								{/if}
								<div
									class="pointer-events-none absolute inset-0 inset-ring"
									aria-hidden="true"
								></div>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="max-h-[20dvh] overflow-y-auto text-center leading-snug">
				{#if current_item.meta.caption}{current_item.meta.caption}{/if}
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
							aria-label="Fichier {item.index}"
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

	.lightbox-stage {
		/* Each top control reserves 8rem. A height-fitted image that exceeds
		   that middle space moves down by one control row (including its gap). */
		--control-row: 2rem;
		--media-top: clamp(
			0px,
			round(up, calc(100cqh * var(--media-ratio) - (100cqw - 16rem)), var(--control-row)),
			var(--control-row)
		);
		--media-width: min(100cqw, calc((100cqh - var(--media-top)) * var(--media-ratio)));
	}

	/* Hide scrollbar but keep scroll functionality */
	.scrollbar-none {
		scrollbar-width: none;
	}
	.scrollbar-none::-webkit-scrollbar {
		display: none;
	}
</style>

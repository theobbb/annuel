<script lang="ts">
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';

	import { onMount, type Snippet } from 'svelte';
	import Tabs from './collection/tabs.svelte';
	import { use_intersection_observer } from '$lib/utils/intersection-observer';
	import type { ClassValue } from 'svelte/elements';
	import Image from './media/image.svelte';

	let {
		scroll_top = $bindable(true),
		class: cx,
		title,
		children
	}: { scroll_top?: boolean; title?: string; class?: ClassValue; children?: Snippet } = $props();

	//let scroll_top = $state(true);
	let sentinel: HTMLDivElement;
	const current_year = $derived(page.params.year || page.data.years[0]?.id || '2026');
	const select_year_open = $derived(page.url.searchParams.get('annees') === '1');

	function on_intersect(entry: IntersectionObserverEntry) {
		// entry.isIntersecting === true  -> Sentinel is visible (User is at the TOP)
		// entry.isIntersecting === false -> Sentinel is hidden (User has SCROLLED DOWN)

		if (entry.isIntersecting) {
			scroll_top = true;
		} else {
			scroll_top = false;
		}
	}

	onMount(() => {
		if (!sentinel) return;
		const cleanup_observer = use_intersection_observer(sentinel, on_intersect, {
			root: null, // Use the browser viewport
			rootMargin: '0px', // Trigger exactly at the edge
			threshold: [0, 1] // Trigger when the first/last pixel enters/leaves
		});

		return cleanup_observer;
	});
</script>

<div bind:this={sentinel}></div>

<header
	class={[
		'-mx-gap- lg:gap-x-gap- sticky top-0 z-100 -mx-page-x grid grid-cols-[1fr_auto_1fr] gap-y-2! bg-background px-page-x py-2.5 whitespace-nowrap',
		'ease transition-[border,translate] duration-400',
		cx
	]}
>
	<div class=" flex h-fit items-center gap-6 text-sm uppercase">
		<div class="flex items-center gap-px">Accueil</div>
		<a href="/{current_year}/projets">Projets</a>
		<a href="/{current_year}/finissant-es">Finissant.es</a>
	</div>
	<div class="-my-2- -mt-0.5 text-center text-2xl leading-[100%] whitespace-normal">
		{#if title}
			<h1>{title}</h1>
		{:else}
			<a class="uppercase" href="/{current_year}">Annuel de design</a>
		{/if}
	</div>
	<div class="flex justify-end text-right">
		<div class="flex items-center gap-6 text-sm uppercase">
			<a
				class="flex items-center gap-px"
				href={url_query_param(page.url.href, {
					annees: select_year_open ? null : '1'
				})}
				aria-expanded={select_year_open}
				aria-controls="select-year"
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				data-sveltekit-replacestate
			>
				{current_year}
				<div class="icon-[ri--expand-up-down-line]"></div>
			</a>
			<a class="" href="/{current_year}/programmes">Programmes</a>

			<a
				href="/recherche"
				class:underline={page.url.pathname === '/recherche'}
				aria-current={page.url.pathname === '/recherche' ? 'page' : undefined}>Rechercher</a
			>
		</div>
	</div>

	<!-- <div class="col-span-3 row-start-1 md:col-span-2">
		<a class="-mx-2 -my-1 px-2 py-1" href="/{current_year}">
			<span class="">Annuel</span>

			<span class="max-sm:hidden- max-[23rem]:hidden">de design</span>
		</a>
	</div>
	{#if page.params.year}
		<div
			class="col-span-7 row-start-1 flex tracking-[-0.5%] max-lg:justify-end sm:col-span-6 sm:col-start-7 sm:row-start-1 lg:col-span-4 lg:col-start-3"
		>
			<Tabs />
		</div>
	{/if} -->
	<!-- {@render children?.()} -->
</header>

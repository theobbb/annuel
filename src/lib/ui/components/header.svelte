<script lang="ts">
	import { page } from '$app/state';

	import { onMount, type Snippet } from 'svelte';
	import Tabs from './collection/tabs.svelte';
	import { use_intersection_observer } from '$lib/utils/intersection-observer';
	import type { ClassValue } from 'svelte/elements';

	let {
		scroll_top = $bindable(true),
		class: cx,
		title,
		children
	}: { scroll_top?: boolean; title?: string; class?: ClassValue; children?: Snippet } = $props();

	//let scroll_top = $state(true);
	let sentinel: HTMLDivElement;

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
		'grid-10 sticky top-0 z-100 -mx-gap items-center gap-y-2! bg-background px-gap py-2.5 whitespace-nowrap lg:gap-x-gap',
		'ease transition-[border,translate] duration-400',
		cx
	]}
>
	<div class="col-span-4 flex items-center gap-6 text-sm uppercase">
		<div class="tabular-nums">2026</div>
		<a href="/{page.params.year}/projets">Projets</a>
		<a href="/{page.params.year}/finissant-es">Finissant.es</a>
	</div>
	<div class="col-span-2 -my-2 text-center text-2xl">
		{#if title}
			<h1>{title}</h1>
		{:else}
			<a class="uppercase" href="/{page.params.year}">Annuel de design</a>
		{/if}
	</div>

	<!-- <div class="col-span-3 row-start-1 md:col-span-2">
		<a class="-mx-2 -my-1 px-2 py-1" href="/{page.params.year}">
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
	{@render children?.()}
</header>

<script lang="ts">
	import { page } from '$app/state';
	import { use_search } from '$lib/store/search-context.svelte';
	import { url_query_param } from '$lib/utils/url';

	import { onMount, type Snippet } from 'svelte';
	import Tabs from './collection/tabs.svelte';
	import { use_intersection_observer } from '$lib/utils/intersection-observer';
	import type { ClassValue } from 'svelte/elements';
	import Image from './media/image.svelte';
	import { resolve } from '$app/paths';

	let {
		scroll_top = $bindable(true),
		class: cx,
		title,
		children
	}: { scroll_top?: boolean; title?: string; class?: ClassValue; children?: Snippet } = $props();

	let menu_open = $state(false);
	const archive_open = $derived(page.url.searchParams.get('annees') === '1');

	//let scroll_top = $state(true);
	let sentinel: HTMLDivElement;
	const search = use_search();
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

	const links = [
		{ name: 'Accueil', href: '/[year]' },
		{ name: 'Projets', href: '/[year]/projets' },
		{ name: 'Finissant.es', href: '/[year]/finissant-es' }
	] as const;
</script>

<div bind:this={sentinel}></div>

<header
	class={[
		'-mx-gap- lg:gap-x-gap- sticky top-0 z-100 -mx-page-x grid grid-cols-[1fr_auto_1fr] gap-y-2! bg-background px-page-x py-2.5 whitespace-nowrap max-md:gap-x-4',
		'ease transition-[border,translate] duration-400',
		cx
	]}
>
	<div class="flex h-fit items-center gap-6 text-sm uppercase max-lg:hidden">
		{#each links as { name, href }}
			{@const active =
				href == '/[year]' ? page.route.id == '/[year]' : page.route.id?.startsWith(href)}
			<a href={resolve(href, { year: current_year })} class={[active ? 'underline' : '']}>
				{name}
			</a>
		{/each}
	</div>
	<div
		class={[
			'py-12- absolute top-12 right-0 left-0 z-100 border-b bg-background px-page-x py-6 shadow-lg transition',
			menu_open ? '' : 'pointer-events-none -translate-y-4 opacity-0'
		]}
	>
		<div class="gap-4- flex flex-col items-center border-t text-center text-xl uppercase">
			{#each links as { name, href }, i}
				{@const active = i == 0 ? page.route.id == '/[year]' : page.route.id?.startsWith(href)}
				<a
					href={resolve(href, { year: current_year })}
					class={['block w-full  border-b py-2', active ? 'underline' : '']}
				>
					{name}
				</a>
			{/each}
		</div>
		<div class="mt-4 flex justify-between">
			<a
				class="-m-1.5 flex items-center gap-px p-1.5"
				href={url_query_param(page.url.href, {
					annees: select_year_open ? null : '1'
				})}
				aria-expanded={select_year_open}
				aria-controls="select-year"
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				data-sveltekit-replacestate
			>
				<span class={[archive_open ? 'underline' : '']}>{current_year}</span>
				<div class="icon-[ri--expand-up-down-line]"></div>
			</a>
			<a class="-m-1.5 p-1.5 uppercase" href="/{current_year}/programmes">Programmes</a>
		</div>
	</div>
	<div class="z-100 lg:hidden">
		<button
			onclick={() => (menu_open = !menu_open)}
			class="-m-1.5 flex cursor-pointer items-center justify-center p-1.5 text-3xl"
		>
			<div class="icon-[clarity--menu-line]"></div>
		</button>
	</div>
	<div
		class="mt-1- relative z-80 -mt-0.5 flex items-center text-center text-xl leading-[100%] whitespace-normal lg:text-2xl"
	>
		{#if title && !menu_open}
			<h1>{title}</h1>
		{:else}
			<a class="uppercase" href="/{current_year}">Annuel de design</a>
		{/if}
		<button
			class="absolute -inset-x-3 -inset-y-1.5 cursor-pointer md:hidden"
			onclick={() => (menu_open = !menu_open)}
		></button>
	</div>
	<div class="flex justify-end text-right max-lg:hidden">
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

			<button
				type="button"
				data-search-trigger
				aria-haspopup="dialog"
				aria-controls="global-search-drawer"
				aria-expanded={!!search.drawer}
				class="cursor-pointer uppercase hover:underline"
				class:underline={!!search.drawer}
				onclick={(event) => search.open(event.currentTarget)}>Rechercher</button
			>
		</div>
	</div>
	<div class="z-100 flex justify-end lg:hidden">
		<button
			onclick={(event) => search.open(event.currentTarget)}
			class="icon-[clarity--search-line] text-3xl"
		></button>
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

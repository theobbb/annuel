<script lang="ts">
	import { goto, afterNavigate, invalidate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { onDestroy, untrack } from 'svelte';
	import Header from '$lib/ui/components/header.svelte';
	import Pagination from '$lib/ui/components/pagination.svelte';
	import Image from '$lib/ui/components/media/image.svelte';

	const { data } = $props();
	let query = $state(untrack(() => data.results.query));
	let timer: ReturnType<typeof setTimeout> | undefined;
	let waiting = $state(false);
	const loading = $derived(waiting || navigating.to?.url.pathname === '/recherche');

	function search() {
		clearTimeout(timer);
		waiting = false;
		const url = new URL('/recherche', window.location.origin);
		if (query.trim()) url.searchParams.set('q', query.trim());
		if (url.href === window.location.href) invalidate('annuel:search');
		else goto(url, { replaceState: true, noScroll: true, keepFocus: true });
	}

	function debounce() {
		clearTimeout(timer);
		waiting = true;
		timer = setTimeout(search, 300);
	}

	afterNavigate(({ type }) => {
		if (type === 'popstate' || type === 'link') {
			clearTimeout(timer);
			waiting = false;
			query = data.results.query;
		}
	});
	onDestroy(() => clearTimeout(timer));
</script>

<Header />

<main class="mx-auto mt-16 mb-24 max-w-280">
	<h1 class="mb-8 text-3xl">Rechercher</h1>
	<form
		action="/recherche"
		method="GET"
		class="mb-12"
		onsubmit={(event) => {
			event.preventDefault();
			search();
		}}
	>
		<label for="global-search" class="mb-2 block">Titre de projet ou nom de finissant.e</label>
		<div class="flex gap-4">
			<input
				id="global-search"
				name="q"
				type="search"
				bind:value={query}
				oninput={debounce}
				maxlength="200"
				autocomplete="off"
				class="min-w-0 flex-1 border px-3 py-2 outline-offset-4"
			/>
			<button type="submit" class="cursor-pointer underline">Rechercher</button>
		</div>
		<p class="mt-2 text-sm text-muted">Toutes les éditions de l’Annuel de design.</p>
	</form>

	<div aria-live="polite" aria-atomic="true" class="mb-6">
		{#if loading}
			<p role="status">Recherche en cours…</p>
		{:else if data.search_error}
			<p role="alert">{data.search_error}</p>
		{:else if data.results.query}
			<p>
				{data.results.totalItems}
				{data.results.totalItems === 1 ? 'résultat' : 'résultats'} pour « {data.results.query} »
			</p>
		{/if}
	</div>
	{#if !loading && !data.search_error}
		<div class="space-y-8">
			{#each data.results.items as project (project.id)}
				<article class="grid grid-cols-[5rem_1fr] gap-4 border-t pt-4 sm:grid-cols-[8rem_1fr]">
					<a
						href="/{project.year}/projets/{project.id}"
						aria-label={project.name}
						class="aspect-4/5 bg-placeholder"
					>
						{#if project.thumbnail}
							<Image
								record_id={project.id}
								filename={project.thumbnail}
								collection="projects"
								sizes="400x500"
								sizes_attr="128px"
								alt=""
								class="h-full"
							/>
						{/if}
					</a>
					<div>
						<div class="mb-2 text-sm text-muted">Annuel {project.year}</div>
						<h2 class="mb-2 text-xl">
							<a href="/{project.year}/projets/{project.id}">{project.name}</a>
						</h2>
						<ul>
							{#each project.students as student (student.id)}
								<li>
									<a href="/{student.year}/finissant-es/{student.id}"
										>{student.first_name} {student.last_name}</a
									>
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>
		<Pagination current_page={data.results.page} total_pages={data.results.totalPages} />
	{/if}
</main>

<svelte:head>
	<title>Rechercher — Annuel de design</title>
	<meta name="robots" content="noindex,follow" />
	<meta
		name="description"
		content="Rechercher un projet ou un nom de finissant.e dans toutes les éditions de l’Annuel de design."
	/>
</svelte:head>

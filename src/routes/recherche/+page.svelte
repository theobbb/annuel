<script lang="ts">
	import { goto, afterNavigate, beforeNavigate, invalidate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { onDestroy, untrack } from 'svelte';
	import type { Snapshot } from './$types';
	import Header from '$lib/ui/components/header.svelte';
	import Pagination from '$lib/ui/components/pagination.svelte';
	import Image from '$lib/ui/components/media/image.svelte';
	import Highlight from '$lib/ui/components/search-highlight.svelte';

	const { data } = $props();
	let query = $state(untrack(() => data.results.query));
	let annee = $state(untrack(() => data.filters.annee));
	let timer: ReturnType<typeof setTimeout> | undefined;
	let waiting = $state(false);
	let refreshing = $state(false);
	let editing_entry = false;
	let navigation_id = 0;
	const loading = $derived(waiting || refreshing || navigating.to?.url.pathname === '/recherche');

	async function search(mode: 'typing' | 'submit' | 'filter') {
		clearTimeout(timer);
		waiting = false;
		const id = ++navigation_id;
		const url = new URL('/recherche', window.location.origin);
		if (query.trim()) url.searchParams.set('q', query.trim());
		if (annee) url.searchParams.set('annee', annee);
		if (url.href === window.location.href) {
			if (mode === 'submit') {
				editing_entry = false;
				refreshing = true;
				try {
					await invalidate('annuel:search');
				} finally {
					refreshing = false;
				}
			}
			return;
		}
		// The first live update starts a provisional history entry. Later
		// keystrokes replace it; submitting commits it. The previous submitted
		// search remains available through Back, without one entry per character.
		await goto(url, {
			replaceState: mode !== 'filter' && editing_entry,
			noScroll: true,
			keepFocus: true
		});
		if (id === navigation_id) editing_entry = mode === 'typing';
	}

	function debounce() {
		clearTimeout(timer);
		waiting = true;
		timer = setTimeout(() => search('typing'), 300);
	}

	function year_url(year: string) {
		const url = new URL('/recherche', page.url.origin);
		if (query.trim()) url.searchParams.set('q', query.trim());
		if (year) url.searchParams.set('annee', year);
		return url.href;
	}

	function select_year(event: MouseEvent, year: string) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		annee = year;
		search('filter');
	}

	beforeNavigate(({ to, type }) => {
		if (type === 'link' || type === 'popstate' || to?.url.pathname !== '/recherche') {
			clearTimeout(timer);
			waiting = false;
			navigation_id++;
		}
	});

	afterNavigate(({ type }) => {
		if (type === 'popstate' || type === 'link') {
			clearTimeout(timer);
			waiting = false;
			editing_entry = false;
			navigation_id++;
			query = data.results.query;
			annee = data.filters.annee;
		}
	});
	onDestroy(() => clearTimeout(timer));

	// SvelteKit restores document scroll on history navigation; snapshots also
	// retain the form state when returning from a project or student profile.
	export const snapshot: Snapshot = {
		capture: () => ({
			query: data.results.query,
			annee: data.filters.annee
		}),
		restore: (value) => {
			query = value.query;
			annee = value.annee;
		}
	};
</script>

<Header />

<main class="mx-auto mt-16 mb-24 max-w-280">
	<h1 class="mb-8 text-3xl">Rechercher</h1>
	<form
		action="/recherche"
		method="GET"
		class="mb-8"
		onsubmit={(event) => {
			event.preventDefault();
			search('submit');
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
		<input type="hidden" name="annee" value={annee} />
		<div class="mt-4 min-w-0">
			<div class="mb-1 text-sm">Année</div>
			<nav aria-label="Années" class="flex max-w-full gap-2 overflow-x-auto py-2">
				<a
					href={year_url('')}
					onclick={(event) => select_year(event, '')}
					aria-current={!annee ? 'true' : undefined}
					class={[
						'shrink-0 rounded-full border px-4 py-1.5 text-sm whitespace-nowrap transition',
						!annee ? 'bg-foreground text-background' : 'hover:bg-foreground/5'
					]}>Toutes les années</a
				>
				{#each data.years as year}
					<a
						href={year_url(year.id)}
						onclick={(event) => select_year(event, year.id)}
						aria-current={annee === year.id ? 'true' : undefined}
						class={[
							'shrink-0 rounded-full border px-4 py-1.5 text-sm whitespace-nowrap transition',
							annee === year.id ? 'bg-foreground text-background' : 'hover:bg-foreground/5'
						]}>{year.id}</a
					>
				{/each}
			</nav>
		</div>
	</form>

	<div class="mb-6 min-h-12" aria-live="polite" aria-atomic="true">
		{#if loading}
			<p role="status" class="text-sm text-muted">Mise à jour des résultats…</p>
		{:else if data.search_error}
			<p role="alert">{data.search_error}</p>
		{:else if data.results.query}
			<p>
				{data.results.totalItems}
				{data.results.totalItems === 1 ? 'projet' : 'projets'} et {data.results.students.totalItems}
				{data.results.students.totalItems === 1 ? 'finissant.e' : 'finissant.es'} pour « {data
					.results.query} »
			</p>
		{/if}
	</div>

	<div aria-busy={loading}>
		{#if !data.search_error}
			{#if data.results.students.totalItems > 0}
				<section aria-labelledby="student-results" class="mb-12">
					<h2 id="student-results" class="mb-4 text-xl">
						Finissant.es <span class="text-sm text-muted">({data.results.students.totalItems})</span
						>
					</h2>
					<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each data.results.students.items as student (student.id)}
							<a
								href="/{student.year}/finissant-es/{student.id}"
								class="flex items-start gap-3 border p-3"
							>
								<div class="aspect-2/3 w-16 shrink-0 bg-placeholder">
									{#if student.headshot}<Image
											record_id={student.id}
											filename={student.headshot}
											collection="students"
											sizes="400x0"
											sizes_attr="64px"
											alt=""
											class="h-full"
										/>{/if}
								</div>
								<div>
									<Highlight
										text={`${student.first_name} ${student.last_name}`}
										query={data.results.query}
									/>
									<div class="mt-1 text-sm text-muted">Annuel {student.year}</div>
									<div class="text-sm text-muted">
										{data.program_map.get(student.program)?.name || ''}
									</div>
								</div>
							</a>
						{/each}
					</div>
					<div class="student-pagination">
						<Pagination
							current_page={data.results.students.page}
							total_pages={data.results.students.totalPages}
							query_param="student_page"
							label="Pagination des finissant.es"
						/>
					</div>
				</section>
			{/if}
			{#if data.results.query}
				<section aria-labelledby="project-results">
					<h2 id="project-results" class="mb-4 text-xl">
						Projets <span class="text-sm text-muted">({data.results.totalItems})</span>
					</h2>
					{#if data.results.totalItems === 0}<p>
							Aucun projet ne correspond à cette recherche.
						</p>{/if}
					<div class="space-y-8">
						{#each data.results.items as project (project.id)}
							<article
								class="grid grid-cols-[5rem_1fr] gap-4 border-t pt-4 sm:grid-cols-[8rem_1fr]"
							>
								<a
									href="/{project.year}/projets/{project.id}"
									aria-label={project.name}
									class="aspect-4/5 bg-placeholder"
								>
									{#if project.thumbnail}<Image
											record_id={project.id}
											filename={project.thumbnail}
											collection="projects"
											sizes="400x500"
											sizes_attr="128px"
											alt=""
											class="h-full"
										/>{/if}
								</a>
								<div>
									<div class="mb-2 text-sm text-muted">Annuel {project.year}</div>
									<h3 class="mb-2 text-xl">
										<a href="/{project.year}/projets/{project.id}"
											><Highlight text={project.name} query={data.results.query} /></a
										>
									</h3>
									<ul>
										{#each project.students as student (student.id)}<li>
												<a href="/{student.year}/finissant-es/{student.id}"
													><Highlight
														text={`${student.first_name} ${student.last_name}`}
														query={data.results.query}
													/></a
												>
											</li>{/each}
									</ul>
								</div>
							</article>
						{/each}
					</div>
					<Pagination
						current_page={data.results.page}
						total_pages={data.results.totalPages}
						label="Pagination des projets"
					/>
				</section>
			{/if}
		{/if}
	</div>
</main>

<svelte:head>
	<title>Rechercher — Annuel de design</title>
	<meta name="robots" content="noindex,follow" />
	<meta
		name="description"
		content="Rechercher un projet ou un nom de finissant.e dans toutes les éditions de l’Annuel de design."
	/>
</svelte:head>

<style>
	.student-pagination :global(nav) {
		margin-top: 1rem;
		margin-bottom: 0;
	}
</style>

<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import {
		empty_search,
		search_key,
		search_api_url,
		type SearchParams,
		type SearchResponse
	} from '$lib/utils/search-state';
	import { use_search } from '$lib/store/search-context.svelte';
	import Pagination from '../pagination.svelte';
	import Image from '../media/image.svelte';

	const {
		params,
		onchange,
		href,
		restore_scroll,
		onscroll
	}: {
		params: SearchParams;
		onchange: (params: SearchParams) => void | Promise<void>;
		href: (params: SearchParams) => string;
		restore_scroll?: () => number;
		onscroll?: (top: number) => void;
	} = $props();
	const session = use_search();
	let query = $state(untrack(() => params.q));
	let annee = $state(untrack(() => params.annee));
	let results = $state.raw(untrack(() => empty_search(params.q)));
	let error = $state<string | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let waiting = $state(false);
	let requesting = $state(false);
	let refresh = $state(0);
	let handled_refresh = 0;
	let input: HTMLInputElement;
	const loading = $derived(waiting || requesting);

	$effect(() => {
		const selected = params;
		const key = search_key(selected);
		const force = refresh !== handled_refresh;
		handled_refresh = refresh;
		query = selected.q;
		annee = selected.annee;
		waiting = false;
		const controller = new AbortController();
		const show = async (response: SearchResponse) => {
			results = response.results;
			error = response.search_error;
			requesting = false;
			await tick();
			if (!controller.signal.aborted)
				window.scrollTo({ top: restore_scroll?.() ?? 0, behavior: 'instant' });
		};
		const cached = !force && session.cache.get(key);
		if (cached) {
			session.cache_response(key, cached);
			void show(cached);
		} else if (!selected.q) {
			void show({ results: empty_search(), search_error: null });
		} else {
			requesting = true;
			const url = search_api_url(selected, window.location.origin);
			fetch(url, { signal: controller.signal })
				.then(async (response) => {
					const value = (await response.json()) as SearchResponse;
					if (!controller.signal.aborted) {
						session.cache_response(key, value);
						await show(value);
					}
				})
				.catch(() => {
					if (!controller.signal.aborted)
						void show({
							results: empty_search(selected.q),
							search_error:
								'La recherche est momentanément indisponible. Réessayez dans quelques instants.'
						});
				});
		}
		return () => controller.abort();
	});

	function change(mode: 'typing' | 'submit' | 'filter' | 'page', next?: SearchParams) {
		clearTimeout(timer);
		waiting = false;
		const selected = next ?? { q: query.trim(), annee, page: 1, student_page: 1 };
		if (search_key(selected) === search_key(params)) {
			if (mode === 'submit') refresh++;
			return;
		}
		return onchange(selected);
	}
	function debounce() {
		clearTimeout(timer);
		waiting = true;
		timer = setTimeout(() => change('typing'), 300);
	}
	function select_year(event: MouseEvent, year: string) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		annee = year;
		change('filter');
	}
	onMount(() => {
		input.focus({ preventScroll: true });
	});
	onDestroy(() => clearTimeout(timer));
</script>

<svelte:window
	onscroll={() => {
		onscroll?.(window.scrollY);
	}}
/>

<div>
	<form
		class="contents"
		onsubmit={(event) => {
			event.preventDefault();
			change('submit');
		}}
	>
		<div class="sticky top-0 z-100 -mx-page-x space-y-3 bg-background px-page-x py-3">
			<div class=" flex shrink-0 items-center justify-between gap-4 leading-tight">
				<button
					type="button"
					onclick={() => session.close()}
					class="icon-[ri--close-line] cursor-pointer text-xl"
					aria-label="Fermer la recherche"
				>
				</button>
				<button
					type="submit"
					id="search-drawer-title"
					class="cursor-pointer text-right text-sm uppercase hover:underline">Rechercher</button
				>
			</div>
			<!-- <label for="global-search" class="mb-2 block">Titre de projet ou nom de finissant.e</label> -->
			<div class="flex gap-4">
				<input
					id="drawer-search-input"
					bind:this={input}
					aria-label="Titre de projet ou nom de finissant.e"
					name="q"
					type="search"
					bind:value={query}
					oninput={debounce}
					maxlength="200"
					autocomplete="off"
					placeholder="Titre de projet ou nom de finissant.e"
					class="min-w-0 flex-1 border px-3 py-2 outline-none focus:ring"
				/>
				<!-- <button type="submit" class="cursor-pointer underline">Rechercher</button> -->
			</div>
		</div>
		<input type="hidden" name="annee" value={annee} />
		<div class="mt-4- min-w-0">
			<!-- <div class="mb-1 text-sm">Année</div> -->
			<nav
				aria-label="Années"
				class="flex max-w-full gap-6 overflow-x-auto py-2 text-sm whitespace-nowrap uppercase"
			>
				<a
					href={href({ ...params, q: query.trim(), annee: '', page: 1, student_page: 1 })}
					onclick={(event) => select_year(event, '')}
					aria-current={!annee ? 'true' : undefined}
					class={['shrink-0', !annee ? 'underline' : '']}
				>
					Tous les Annuels
				</a>
				{#each page.data.years as year}
					<a
						href={href({ ...params, q: query.trim(), annee: year.id, page: 1, student_page: 1 })}
						onclick={(event) => select_year(event, year.id)}
						aria-current={annee === year.id ? 'true' : undefined}
						class={['shrink-0', annee === year.id ? 'underline' : '']}
					>
						{year.id}
					</a>
				{/each}
			</nav>
		</div>
	</form>

	<div class="">
		<div class="mb-4 text-sm" aria-live="polite" aria-atomic="true">
			{#if loading}
				<p role="status" class="text-sm text-muted">Mise à jour des résultats…</p>
			{:else if error}
				<p role="alert">{error}</p>
			{:else if results.query}
				<p>
					{results.totalItems}
					{results.totalItems === 1 ? 'projet' : 'projets'} et {results.students.totalItems}
					{results.students.totalItems === 1 ? 'finissant.e' : 'finissant.es'} pour « {results.query}
					»
				</p>
			{/if}
		</div>

		<div aria-busy={loading} class="">
			{#if !error}
				{#if results.students.totalItems > 0}
					<section aria-labelledby="student-results" class="">
						<!-- <h2 class="-mb-1 flex justify-between text-xl uppercase">
							<div>{results.students.totalItems} Finissant.es</div>
						</h2> -->

						<div class="ml-page-x- -mx-page-x grid grid-cols-3 gap-4 bg-white p-page-x">
							{#each results.students.items as student (student.id)}
								<!-- <StudentCard {student} year={student.year} subtitle="Annuel {student.year}" /> -->
								<a
									href="/{student.year}/finissant-es/{student.slug || student.id}"
									class="group flex- relative block justify-between gap-4"
								>
									<div class="absolute -inset-2 group-hover:inset-ring"></div>
									<div class="w-20- aspect-2/3 shrink-0 bg-placeholder">
										{#if student.headshot}<Image
												record_id={student.id}
												filename={student.headshot}
												collection="students"
												sizes="400x0"
												sizes_attr="100px"
												alt=""
												class="h-full"
											/>
										{/if}
									</div>
									<div class="mt-1">
										<h2 class=" leading-tight">
											{student.first_name}
											{student.last_name}
										</h2>
									</div>
								</a>
							{/each}
						</div>
						<div class="mt-2 mb-4">
							<Pagination
								current_page={results.students.page}
								total_pages={results.students.totalPages}
								query_param="recherche_student_page"
								base_url={href(params)}
								onpage={(number) => change('page', { ...params, student_page: number })}
								label="Pagination des finissant.es"
							/>
						</div>
					</section>
				{/if}
				{#if results.query}
					<section aria-labelledby=" project-results" class="">
						<!-- <h2 id="project-results" class="-mb-1 text-xl uppercase">
							{results.totalItems} Projets
						</h2> -->

						{#if results.totalItems === 0}<p>Aucun projet ne correspond à cette recherche.</p>{/if}
						<div class="-mx-page-x space-y-4 bg-white p-page-x">
							{#each results.items as project (project.id)}
								<article class="group relative grid grid-cols-3 gap-4">
									<a
										class="absolute inset-0"
										href="/{project.year}/projets/{project.slug || project.id}"
										aria-label={project.name}
									>
										<div class="absolute -inset-2 group-hover:inset-ring"></div>
									</a>
									<div class="aspect-4/5 shrink-0 bg-placeholder">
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
									</div>
									<div class="col-span-2 leading-tight">
										<h3 class="mb-1">
											<a href="/{project.year}/projets/{project.slug || project.id}">
												{project.name}
											</a>
										</h3>
										<div class="text-muted">
											<ul class="flex flex-col leading-tight">
												{#each project.students as student}<li>
														<a
															class="relative z-10"
															href="/{student.year}/finissant-es/{student.slug || student.id}"
															><span class="opacity-70">[</span> {student.first_name}
															{student.last_name} <span class="opacity-70">]</span></a
														>
													</li>{/each}
											</ul>
										</div>
										<!-- <div class="text-right- mb-2 text-xs text-muted">{project.year}</div> -->
									</div>
								</article>
							{/each}
						</div>

						<div class="mb-4">
							<Pagination
								current_page={results.page}
								total_pages={results.totalPages}
								label="Pagination des projets"
								query_param="recherche_page"
								base_url={href(params)}
								onpage={(number) => change('page', { ...params, page: number })}
							/>
						</div>
					</section>
				{/if}
			{/if}
		</div>
	</div>
</div>

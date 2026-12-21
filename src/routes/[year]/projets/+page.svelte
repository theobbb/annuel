<script lang="ts">
	import ActiveFilter from '$lib/ui/components/collection/active-filter.svelte';
	import { page } from '$app/state';
	import ProjectCard from '$lib/ui/components/project/project-card.svelte';
	import ProjectRow from '$lib/ui/components/project/project-row.svelte';
	import { shuffle_array } from '$lib/utils/shuffle';
	import CollectionLayout from '$lib/ui/components/collection/collection-layout.svelte';
	import { use_seed } from '$lib/store/seed-ctx.svelte.js';
	import CollectionEmpty from '$lib/ui/components/collection/collection-empty.svelte';
	import { string_normalize } from '$lib/utils/string.js';
	import Pagination from '$lib/ui/components/pagination.svelte';

	const { data } = $props();
	const { projects } = $derived(data);

	const seed = use_seed();

	const url_program = $derived(page.url.searchParams.get('programme') || '');
	const url_search_view = $derived(page.url.searchParams.get('vue') || '');

	const view: 'grille' | 'liste' = $derived(url_search_view == 'liste' ? 'liste' : 'grille');

	const url_search = $derived(page.url.searchParams.get('search') ?? '');

	const filtered_projects = $derived.by(() => {
		const program = url_program;
		const query = string_normalize(url_search);

		return projects.filter((p) => {
			if (program && !p.expand.students.some((s) => s.program === program)) return false;

			if (query) {
				const students_text = p.expand.students
					.map((s) => `${s.first_name} ${s.last_name}`)
					.join(' ')
					.toLowerCase();

				const haystack = string_normalize(`${p.name} ${students_text}`);
				return haystack.includes(query);
			}

			return true;
		});
	});
	const shuffled_projects = $derived(shuffle_array(filtered_projects, seed.value));

	$effect(() => {
		seed.set_projects(
			shuffled_projects.map((p) => p.slug || p.id),
			page.params.year || ''
		);
	});

	const page_size = $derived(view === 'liste' ? 24 : 50);
	const total_pages = $derived(Math.max(1, Math.ceil(shuffled_projects.length / page_size)));
	const requested_page = $derived(Number(page.url.searchParams.get('page') || 1));
	const current_page = $derived(
		Number.isSafeInteger(requested_page) ? Math.min(total_pages, Math.max(1, requested_page)) : 1
	);
	const visible_projects = $derived(
		shuffled_projects.slice((current_page - 1) * page_size, current_page * page_size)
	);
	const is_empty = $derived(filtered_projects.length == 0);
</script>

<CollectionLayout items={data.projects} {view}>
	{#snippet filters()}
		{#if url_program}
			<ActiveFilter
				label={page.data.program_map.get(url_program)?.name ?? 'Programme'}
				query_param="programme"
			/>
		{/if}
	{/snippet}
	<div
		class={[
			'',
			view == 'grille' ? 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : ''
		]}
	>
		{#each visible_projects as project (project.id)}
			{#if url_search_view == 'liste'}
				<ProjectRow {project} students={project.expand.students} reverse />
			{:else}
				<ProjectCard {project} students={project.expand.students} />
			{/if}
		{/each}
	</div>
	<div class="mt-4"><Pagination {current_page} {total_pages} /></div>
	{#if is_empty}
		<CollectionEmpty />
	{/if}
</CollectionLayout>

<!-- <button
	class="fixed right-9 bottom-0 z-10 flex size-gap cursor-pointer items-center justify-center border bg-background text-sm transition not-hover:text-muted"
	title="Mélanger"
	onclick={() => seed.shuffle()}
>
	<div class="icon-[ri--shuffle-line]"></div>
</button> -->

<svelte:head>
	<title>Annuel {page.params.year} — Projets</title>
	<meta
		name="description"
		content="Annuel de design {page.params
			.year} — Les projets des finissant.es de l’école de design de l’UQAM"
	/>
</svelte:head>

<script lang="ts">
	import { use_seed } from '$lib/store/seed-ctx.svelte';
	import ActiveFilter from '$lib/ui/components/collection/active-filter.svelte';
	import { shuffle_array } from '$lib/utils/shuffle';
	import { page } from '$app/state';
	import StudentsGrid from './students-grid.svelte';
	import StudentsList from './students-list.svelte';
	import CollectionLayout from '$lib/ui/components/collection/collection-layout.svelte';
	import CollectionEmpty from '$lib/ui/components/collection/collection-empty.svelte';
	import { string_normalize } from '$lib/utils/string.js';

	const { data } = $props();

	const { students } = $derived(data);
	const seed = use_seed();

	const url_program = $derived(page.url.searchParams.get('programme') || '');
	const url_search_view = $derived(page.url.searchParams.get('vue') || '');

	const view: 'grille' | 'liste' = $derived(url_search_view == 'liste' ? 'liste' : 'grille');

	const team_only = $derived(page.url.searchParams.get('filtre') === 'equipe');

	const url_search = $derived(page.url.searchParams.get('search') ?? '');

	const filtered_students = $derived.by(() => {
		const program = url_program;
		const query = string_normalize(url_search);

		return students.filter((s) => {
			if (team_only && !page.data.member_roles_by_student?.get(s.id)?.length) return false;
			if (program && s.program != program) return false;

			if (query) {
				const haystack = string_normalize(`${s.first_name} ${s.last_name}`);
				return haystack.includes(query);
			}

			return true;
		});
	});
	const shuffled_students = $derived(shuffle_array(filtered_students, seed.value));
</script>

<CollectionLayout items={data.students} {view}>
	{#snippet filters()}
		{#if team_only}
			<ActiveFilter label="Équipe {page.params.year}" query_param="filtre" />
		{/if}
		{#if url_program}
			<ActiveFilter
				label={page.data.program_map.get(url_program)?.name ?? 'Programme'}
				query_param="programme"
			/>
		{/if}
	{/snippet}
	<div class="mt-16- mb-48">
		{#if filtered_students.length == 0}
			<CollectionEmpty />
		{/if}
		{#if view == 'grille'}
			<StudentsGrid students={shuffled_students} />
		{:else}
			<StudentsList students={filtered_students} />
		{/if}
	</div>
</CollectionLayout>

<svelte:head>
	<title>Annuel {page.params.year} — Finissant.es</title>
	<meta
		name="description"
		content="Annuel de design {page.params.year} — Les finissant.es de l’école de design de l’UQAM"
	/>
</svelte:head>

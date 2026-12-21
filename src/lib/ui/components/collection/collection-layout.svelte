<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import Header from '../header.svelte';
	import Programs from './programs.svelte';
	import Views from './views.svelte';
	import Search from './search.svelte';
	import { url_query_param } from '$lib/utils/url';
	import { page } from '$app/state';

	const {
		view,
		children,
		filters
	}: {
		items: (StudentsRecord | ProjectsRecord)[];
		view: 'grille' | 'liste';
		children: Snippet;
		filters?: Snippet;
	} = $props();

	let scroll_top = $state(true);
	const current_program = $derived(page.url.searchParams.get('programme') || '');
</script>

<Header bind:scroll_top>
	<div
		class={['relative z-100 col-span-2 col-start-9 flex justify-end max-lg:hidden lg:row-start-1']}
	>
		<Programs />
	</div>
</Header>

<!-- MOBILE ONLY → so it doesnt stick top -->

<!-- <div class={['mt-16 flex justify-end lg:hidden']}>
	<Programs />
</div>

<div class="mt-gap mb-2 max-lg:mb-16 lg:mt-8">
	<div class="">
		<div class={['flex grid-cols-10 items-center gap-gap py-3 md:grid']}>
			<div class="col-span-3">
				<Views {view} />
			</div>
			<div class="col-span-7 flex-1 lg:col-span-3 lg:col-start-8">
				<Search />
			</div>
		</div>
	</div>
</div> -->
<div class="mt-4 mb-3">
	<div class="flex- items-end justify-between gap-24 space-y-2 text-sm leading-[90%]">
		<div>
			<!-- <div class="mb-1 text-eyebrow">Présentation</div> -->
			<div class="flex flex-wrap gap-4 space-y-1 uppercase">
				{#if filters}
					{@render filters()}
				{/if}
				{#each ['grille', 'liste'] as presentation}
					<div>
						<a
							href={url_query_param(page.url.href, { vue: presentation, page: null })}
							class:underline={view === presentation}
							aria-current={view === presentation ? 'true' : undefined}
						>
							{presentation === 'grille' ? 'Grille' : 'Liste'}
						</a>
					</div>
				{/each}
			</div>
		</div>
		<!-- <div class="">
			<div class="mb-1 text-eyebrow">Programme</div>
			<div class="flex gap-4 space-y-1">
				<div class="uppercase">
					<a
						href={url_query_param(page.url.href, { programme: null, page: null })}
						class:underline={!current_program}
						aria-current={!current_program ? 'true' : undefined}
					>
						Tous les programmes
					</a>
				</div>
				{#each page.data.programs as program}
					<div class="text-right uppercase">
						<a
							href={url_query_param(page.url.href, { programme: program.id, page: null })}
							class:underline={current_program === program.id}
							aria-current={current_program === program.id ? 'true' : undefined}
						>
							<span>{program.name}</span>
							<span class="min-w-9- inline-block">({program.code})</span>
						</a>
					</div>
				{/each}
			</div>
		</div> -->
	</div>
</div>
<div class="mb-16">{@render children()}</div>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ProjectsRecord, StudentsRecord } from '$lib/pocketbase.types';
	import Header from '../header.svelte';
	import Programs from './programs.svelte';
	import Views from './views.svelte';
	import Search from './search.svelte';
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';

	const {
		view,
		children
	}: { items: (StudentsRecord | ProjectsRecord)[]; view: 'grille' | 'liste'; children: Snippet } =
		$props();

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

<div class={['mt-16 flex justify-end lg:hidden']}>
	<Programs />
</div>

<!-- <div class="mt-gap mb-2 max-lg:mb-16 lg:mt-8">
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
<div class="grid grid-cols-5">
	<div>
		<div class="sticky top-24">
			<div class="space-y-12 text-sm leading-[90%]">
				<div>
					<div class="mb-1 text-eyebrow">Présentation</div>
					<div class="space-y-1">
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
				<div>
					<div class="mb-1 text-eyebrow">Programme</div>
					<div class="space-y-1">
						<div>
							<a
								href={url_query_param(page.url.href, { programme: null, page: null })}
								class:underline={!current_program}
								aria-current={!current_program ? 'true' : undefined}
							>
								Tous les programmes
							</a>
						</div>
						{#each page.data.programs as program}
							<div>
								<a
									href={url_query_param(page.url.href, { programme: program.id, page: null })}
									class:underline={current_program === program.id}
									aria-current={current_program === program.id ? 'true' : undefined}
								>
									<span class="inline-block min-w-9">{program.code}</span>
									<span>{program.name}</span>
								</a>
							</div>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
	<div class="col-span-4 mt-16">{@render children()}</div>
</div>

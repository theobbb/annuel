<script lang="ts">
	import { page } from '$app/state';
	import ProjectRow from '$lib/ui/components/project/project-row.svelte';
	import Student from '$lib/ui/components/student.svelte';
	import RecordHeader from '$lib/ui/components/record/record-header.svelte';
	import File, { seed_meta_file } from './file.svelte';
	import { afterNavigate, goto, pushState, replaceState } from '$app/navigation';
	import { use_seed } from '$lib/store/seed-ctx.svelte.js';
	import Lightbox, { type LightboxItem } from './lightbox.svelte';
	import { url_query_param } from '$lib/utils/url.js';
	import Header from '$lib/ui/components/header.svelte';
	import Markdown from '$lib/ui/markdown.svelte';
	import ProjectCard from '$lib/ui/components/project/project-card.svelte';

	const { data } = $props();

	const { project } = $derived(data);
	const { meta_files } = $derived(project);

	const files: LightboxItem[] = $derived(
		project.files?.map((file, i) => ({
			file,
			meta: meta_files?.[i] || seed_meta_file,
			index: i + 1
		})) || []
	);

	const seed = use_seed();
	const next_id = $derived.by(() => {
		if (seed.projects?.length > 0) {
			const index = seed.projects.indexOf(data.project.id);
			return seed.projects[(index + 1) % seed.projects.length];
		}
		return data.next_random_id;
	});
	let from_projects = $state(false);

	afterNavigate(({ from }) => {
		if (from?.route.id?.startsWith('/[year]/projects')) from_projects = true;
	});

	function on_back(event: MouseEvent) {
		if (from_projects) {
			event.preventDefault();
			window.history.back();
		}
	}

	const related_projects = $derived.by(() => {
		// 1. Safety check: ensure we have students
		const students = project.expand?.students || [];

		// 2. Flatten: Get all projects from all students
		// IMPORTANT: Use bracket notation with the exact query string
		const all = students.flatMap((s) => s.expand?.['projects(students)'] || []);

		// 3. Deduplicate
		const seen = new Set<string>();
		const unique = [];

		for (const p of all) {
			// Exclude the current project & duplicates
			if (p.id !== project.id && !seen.has(p.id) && !p.draft) {
				seen.add(p.id);
				unique.push(p);
			}
		}

		return unique;
	});

	$effect(() => {
		if (project.background) {
			document.documentElement.style.setProperty('--color-background', project.background);
		} else {
			clear_background();
		}

		if (project.foreground_white) {
			set_foreground_white();
		} else {
			clear_foreground_white();
		}

		return () => {
			clear_background();
			clear_foreground_white();
		};
	});
	function clear_background() {
		document.documentElement.style.removeProperty('--color-background');
		document.documentElement.classList = project.foreground_white ? 'foreground-white' : '';
	}
	function set_foreground_white() {
		if (document.documentElement.classList.contains('foreground-white')) return;
		document.documentElement.classList.add('foreground-white');
	}
	function clear_foreground_white() {
		document.documentElement.classList.remove('foreground-white');
	}

	const seasons = ['Automne', 'Hiver', 'Été'];

	function goto_file(index: number | null) {
		const url = url_query_param(window.location.href, { media: index ? String(index) : null });
		if (page.state.lightboxOpened) {
			replaceState(url, { ...page.state, lightboxIndex: index });
			return;
		}
		// The entry underneath must explicitly represent the closed lightbox,
		// even when the page was originally loaded with a media parameter.
		replaceState(url_query_param(window.location.href, { media: null }), {
			...page.state,
			lightboxIndex: null,
			lightboxOpened: false
		});
		pushState(url, { ...page.state, lightboxIndex: index, lightboxOpened: true });
	}
</script>

<Header title={project.name} />

<!-- <RecordHeader
	back_href="/{page.params.year}/projets"
	description={project.description || ''}
	title={project.name}
>


	{#snippet aside()}
		<div class="">
			<div class="mb-16">
				<div class="mb-1 border-b pb-0.5"><div class="text-muted">Projet par</div></div>
				{#each project.expand.students as student}
					<div><Student {student} /></div>
				{/each}
			</div>
		</div>
	{/snippet}

	<div class="meta col-span-full grid grid-cols-4 gap-gap leading-[1.2]">
		<div class="col-span-2">
			{#if project.session}
				{@const [session_year, session_season] = project.session.split('.')}
				<div>
					<div class=" text-muted">Session</div>
					<div>
						{seasons[Number(session_season)]}
						20{session_year}
					</div>
				</div>
			{/if}
		</div>

		<div class="col-span-2">
			{#if project.class}
				<div>
					<div class=" text-muted">Cours</div>
					<div>{project.class}</div>
				</div>
			{/if}
		</div>
		<div class="col-span-2">
			{#if project.teacher}
				<div>
					<div class=" text-muted">Professeur.e</div>

					<div>{project.teacher}</div>
				</div>
			{/if}
		</div>
	</div>
</RecordHeader> -->

<div class="grid grid-cols-5 gap-8 text-sm">
	<div class="mt-12 max-md:col-span-full">
		<div class="sticky top-24">
			<div class="mb-16 leading-snug">
				<div class="text-eyebrow">Projet par</div>
				{#each project.expand.students as student}
					<div><Student {student} /></div>
				{/each}
			</div>
			<div class={['-mr-2 border-dashed py-1 pr-2 leading-snug text-balance sm:max-md:max-w-lg']}>
				<Markdown text={project.description || ''} />
			</div>
		</div>
	</div>
	<div class="col-span-3 max-md:col-span-full">
		<div class="grid grid-cols-5 gap-3">
			{#each files as { file, meta, index }}
				<File {project} {file} {meta} {index} onclick={(index) => goto_file(index)} />
			{/each}
		</div>
	</div>
	<div class="flex flex-col justify-between max-md:col-span-full max-md:row-start-2">
		<div class="sticky top-24 mt-12 space-y-4 leading-snug">
			{#if project.session}
				{@const [session_year, session_season] = project.session.split('.')}
				<div>
					<div class="text-eyebrow">Session</div>
					<div>
						{seasons[Number(session_season)]}
						20{session_year}
					</div>
				</div>
			{/if}

			{#if project.class}
				<div>
					<div class="text-eyebrow">Cours</div>
					<div>{project.class}</div>
				</div>
			{/if}
			{#if project.teacher}
				<div>
					<div class="text-eyebrow">Professeur.e</div>

					<div>{project.teacher}</div>
				</div>
			{/if}
		</div>
		<div class="sticky bottom-2.5 max-md:hidden">
			{#if next_id}
				<a
					href="/{page.params.year}/projets/{next_id}"
					class="-mx-2 -my-1 flex w-fit items-center gap-1 px-2 py-1 text-right uppercase"
				>
					<span>Projet suivant</span>
					<div class="icon-[ri--arrow-right-long-line] translate-y-0.5"></div>
				</a>
			{/if}
		</div>
	</div>
</div>

<Lightbox {project} {files} />

{#if next_id}
	<div class="mt-4 flex justify-end">
		<a
			href="/{page.params.year}/projets/{next_id}"
			class="-mx-2 -my-1 flex w-fit items-center gap-0.5 px-2 py-1 text-right uppercase md:hidden"
		>
			<span>Projet suivant</span>
			<div class="icon-[ri--arrow-right-long-line]"></div>
		</a>
	</div>
{/if}

{#if related_projects.length}
	<div class="mt-32 mb-12 md:mt-48">
		<div class="text-eyebrow- mb-2 text-xl uppercase">Projets connexes</div>
		<div class="gap-4">
			<div class="col-span-4 col-start-2 grid grid-cols-2 gap-4 md:grid-cols-5">
				{#each related_projects as related_project}
					<ProjectCard project={related_project} students={related_project.expand.students} />
					<!-- <ProjectRow project={related_project} students={related_project.expand.students} /> -->
				{/each}
			</div>
		</div>
	</div>
{/if}

<!-- <div class="mt-32 flex items-center justify-between gap-gap leading-tight text-balance">
	<a
		href="/{page.params.year}/projets"
		onclick={on_back}
		class="-mx-2 -my-1 inline-flex w-fit gap-1 px-2 py-1"
	>
		<div class="icon-[ri--arrow-left-long-line] translate-y-0.5"></div>
		<span>Retour à la liste de projets</span>
	</a>
	{#if next_id}
		<a
			href="/{page.params.year}/projets/{next_id}"
			class="-mx-2 -my-1 inline-flex w-fit items-center gap-1 px-2 py-1 text-right"
		>
			<span>Projet suivant</span>
			<div class="icon-[ri--arrow-right-long-line] translate-y-0.5"></div>
		</a>
	{/if}
</div> -->

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'ArrowRight' && next_id) {
			goto(`/${page.params.year}/projets/${next_id}`);
		}
	}}
/>

<svelte:head>
	<title
		>{project.name}
		— Annuel {page.params.year}
	</title>
	<meta name="description" content={project.description} />
</svelte:head>

<style>
	.meta .text-muted {
		margin-bottom: 0.05rem;
	}
</style>

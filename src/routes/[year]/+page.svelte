<script lang="ts">
	import { page } from '$app/state';
	import Programs from './programs.svelte';
	import Sponsors from './sponsors.svelte';

	import Header from '$lib/ui/components/header.svelte';
	import Sprite from './sprite.svelte';
	import Video from './video.svelte';
	import Text from './text.svelte';
	import Posters from './posters.svelte';
	import Student from '$lib/ui/components/student.svelte';
	import { resolve } from '$app/paths';
	import YearSelect from '$lib/ui/components/year-select.svelte';

	const { data } = $props();
	const { year } = $derived(data);
</script>

<div
	class="-mx-page-x flex justify-center gap-8 bg-black/10 px-page-x py-3 text-sm leading-[1.2] sm:grid-cols-2"
>
	<div>
		<span class="uppercase">Exposition (entrée libre)</span> → 07 au 20 mai 2026, de 12h à 18h
	</div>
	<div class="flex items-center gap-4">
		<div class=""><span class="uppercase">Vernissage</span> → 06 mai 2026</div>

		<div class="-my-0.5 bg-black/80 px-1 py-0.5 text-white uppercase">Billeterie</div>
	</div>
</div>
<Header class={['lg:-mt-48!-']}>
	<a
		class="col-span-4 col-start-9 row-start-1 text-right max-lg:hidden sm:col-span-4 sm:col-start-9 sm:row-start-2 lg:col-span-1 lg:col-start-10 lg:row-start-1"
		href="/archives"
	>
		Archives (+)
	</a>
</Header>
<div class="mb-4 items-end max-md:flex max-md:justify-between">
	<div class=" w-fit leading-[110%] text-muted md:mx-auto md:text-center">
		? une exposition des finissant.es
		<br />
		de l’École de design de l’UQAM
	</div>
	<div class="md:hidden">
		<YearSelect />
	</div>
</div>
<!-- <Sprite /> -->
<!-- <div class="mt-16 grid gap-gap leading-[1.2] sm:grid-cols-2">
				<div class="">Vernissage le 06 mai 2026 <br />à partir de 18h</div>
				<div>Exposition du 07 au 20 mai 2026 <br /> Entrée libre, de 12h à 18h</div>
			</div> -->
<div
	class="@container relative col-span-full aspect-video overflow-hidden max-lg:-mx-gap md:mt-6 lg:col-span-6 lg:col-start-3"
>
	<Video {data} />
</div>
<div class="text-xs leading-[110%] md:text-sm">
	<div class="relative -mx-page-x w-screen scrollbar-thin px-page-x py-4 max-sm:overflow-x-auto">
		<div class="columns-9 contain-[inline-size] max-sm:w-[300vw] sm:columns-3 md:columns-6">
			<!-- <div class="text-eyebrow">Projets</div> -->
			<!-- <div class="-mt-1.5 text-2xl uppercase">Projets</div> -->

			{#each data.projects as project}
				<a
					class="block truncate"
					href={resolve('/[year]/projets/[project]', {
						year: page.params.year,
						project: project.slug || project.id
					})}
				>
					{project.name}
				</a>
			{/each}
		</div>
	</div>
	<div
		class="relative -mx-page-x w-screen scrollbar-thin px-page-x max-sm:overflow-x-auto max-sm:py-2"
	>
		<div
			class=" columns-12 text-muted contain-[inline-size] max-sm:w-[300vw] sm:columns-4 md:columns-8"
		>
			{#each data.students as student}
				<div class="">
					<Student {student} reverse />
				</div>
			{/each}
		</div>
	</div>
</div>
<div class="mt-12 mb-24 md:mb-24"><Sponsors /></div>

<div class="grid-10 lg:mt-24- hidden!">
	<!-- <div class="col-span-2 mt-100 mr-12 max-w-50 text-sm leading-[110%]">
		<div class=" text-eyebrow">Projets</div>
		{#each data.projects as project}
			<div class="truncate">
				{project.name}
			</div>
		{/each}
	</div> -->
	<div class=" min-h-[calc(100svh-30rem)]- col-span-full max-lg:mt-8 lg:col-span-6 lg:col-start-3">
		<!-- <div>
			<div
				class="col-span-full -mx-0.5 text-center text-[10vw] leading-[100%] tracking-[-2%] sm:text-[5vw]
				lg:text-[clamp(2rem,3.6vw,4.6rem)]"
			>
				Une exposition
				<br class="sm:hidden" />
				des finissant.es
				<br />
				<span class="inline-block text-right max-sm:w-full">de l’École de design</span>
				<br class="sm:hidden" />
				<span class="inline-block text-right max-sm:w-full">de l’UQAM</span>
			</div>
		</div> -->
		<!-- <div
			class="@container relative col-span-full aspect-video overflow-hidden max-lg:-mx-gap md:mt-24 lg:col-span-6 lg:col-start-3"
		>
			<Video {data} />
		</div> -->
		<!-- <div class="mt-4 py-4"><Text /></div> -->

		<div class="sticky top-12 mt-24 mb-36 md:mb-48"><Sponsors /></div>
	</div>
	<!-- <div class="col-span-2 mt-100 ml-4 text-sm leading-[110%]">
		<div class="text-eyebrow">Finissant.es</div>

		<div class="flex flex-col text-muted">
			{#each data.students as student}
				<Student {student} reverse />
			{/each}
		</div>
	</div> -->
</div>

<!-- <div class="mt-24 mb-32 md:mt-24 md:mb-48">
	<Programs />
</div>
<div class="mb-36 md:mb-48"><Sponsors /></div>
<Posters />
<Text /> -->

<svelte:head>
	<title>Annuel de design {page.params.year}</title>
	<meta
		name="description"
		content="Annuel de design {page.params
			.year} — Les projets des finissant.es de l’école de design de l’UQAM"
	/>
</svelte:head>

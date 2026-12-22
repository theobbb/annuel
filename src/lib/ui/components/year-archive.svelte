<script>
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { url_query_param } from '$lib/utils/url';
	import Image from './media/image.svelte';

	const open = $derived(page.url.searchParams.get('annees') === '1');

	afterNavigate(({ from }) => {
		if (from && page.url.searchParams.has('annees')) {
			const clean_url = url_query_param(page.url.href, { annees: null });
			const toggled = from.url.searchParams.get('annees') !== page.url.searchParams.get('annees');
			if (toggled && url_query_param(from.url.href, { annees: null }) === clean_url) return;
			goto(clean_url, { replaceState: true, noScroll: true, keepFocus: true });
		}
	});
</script>

{#if open}
	<div
		id="select-year"
		class={['-mx-page-x bg-black/85 px-page-x py-4 text-white', open ? '' : '']}
	>
		<div class=" grid grid-cols-7 gap-4">
			{#each page.data.years as year}
				<a class="group relative block" href="/{year.id}">
					<div class="pointer-events-none absolute -inset-2 ring-white/80 group-hover:ring"></div>
					<div class="text-base">{year.id}</div>

					<div>
						{#if year.poster}
							<Image
								aspect_ratio={2 / 3}
								collection="years"
								record_id={year.id}
								filename={year.poster}
								class="w-full bg-white object-contain"
								alt="Affiche de l’Annuel de design {year.id}"
								sizes="400x0,800x0,1200x0"
							/>
						{:else}
							<div class="aspect-2/3 inset-ring"></div>
						{/if}
					</div>
				</a>
			{/each}
		</div>
		<!-- <div class="flex justify-end">
		<div class="mt-4 max-w-80 text-sm leading-snug">
			Les éditions de l’Annuel de design précédant 2026 (depuis 2012) ne sont pas disponibles sur ce
			site.
		</div>
	</div> -->
	</div>
{/if}

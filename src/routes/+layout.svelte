<script lang="ts">
	import '$lib/style/layout.css';
	import '$lib/style/fonts.css';
	import '$lib/style/markdown.css';

	import Footer from './footer.svelte';

	import { init_seed } from '$lib/store/seed-ctx.svelte';
	import { page } from '$app/state';
	import { init_search } from '$lib/store/search-context.svelte';
	import SearchDrawer from '$lib/ui/components/search/search-drawer.svelte';
	import YearArchive from '$lib/ui/components/year-archive.svelte';

	const { data, children } = $props();

	init_seed(data.seed);
	const search = init_search();
	$effect(() => search.sync(page.state, page.url));
</script>

<div data-page-background>
	<div class="mx-page-x text-sm leading-normal antialiased md:text-base">
		<div class="mx-auto grid min-h-svh w-full max-w-480 grid-rows-[1fr_auto]">
			<div class="">
				<YearArchive />
				{@render children()}
			</div>
			<Footer />
		</div>
	</div>
</div>
{#if search.drawer}<SearchDrawer state={search.drawer} />{/if}

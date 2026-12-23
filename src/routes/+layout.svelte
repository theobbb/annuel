<script lang="ts">
	import '$lib/style/layout.css';
	import '$lib/style/fonts.css';
	import '$lib/style/markdown.css';

	import Footer from './footer.svelte';
	import Seo from '$lib/ui/components/seo.svelte';
	import { page_seo, type PageContent } from '$lib/seo';

	import { init_seed } from '$lib/store/seed-ctx.svelte';
	import { page } from '$app/state';
	import { init_search } from '$lib/store/search-context.svelte';
	import SearchDrawer from '$lib/ui/components/search/search-drawer.svelte';
	import YearArchive from '$lib/ui/components/year-archive.svelte';
	import { asset } from '$app/paths';

	const { data, children } = $props();

	init_seed(data.seed);
	const search = init_search();
	$effect(() => search.sync(page.state, page.url));
</script>

<svelte:head>
	<link rel="icon" href={asset('/favicon-32x32.png')} type="image/png" sizes="32x32" />
	<link rel="icon" href={asset('/favicon.svg')} type="image/svg+xml" sizes="any" />
	<link rel="apple-touch-icon" href={asset('/apple-touch-icon.png')} />
</svelte:head>
<Seo />
{#if data.preview_banner}
	<aside
		class="bg-black px-4 py-2 text-center text-sm text-white"
		aria-label="Site de prévisualisation"
	>
		Ce site est une prévisualisation. Le site officiel est
		<a class="underline underline-offset-2" href="https://annuel-design.uqam.ca"
			>annuel-design.uqam.ca</a
		>.
	</aside>
{/if}
<a
	href="#main-content"
	class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[300] focus:bg-background focus:p-3 focus:underline"
	>Aller au contenu</a
>
<div data-page-background>
	<div class="mx-page-x text-sm leading-normal antialiased md:text-base">
		<div class="mx-auto grid min-h-svh w-full max-w-480 grid-rows-[1fr_auto]">
			<main id="main-content" tabindex="-1">
				<YearArchive />
				{#if page.status < 400 && !page.data.project && !page.data.student}
					<h1 class="sr-only">{page_seo(page.url, page.data as PageContent, '').title}</h1>
				{/if}
				{@render children()}
			</main>
			<Footer />
		</div>
	</div>
</div>
{#if search.drawer}<SearchDrawer state={search.drawer} />{/if}

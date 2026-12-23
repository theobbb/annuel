<script lang="ts">
	import { page } from '$app/state';
	import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
	import { json_ld, page_seo, SITE_NAME, type PageContent } from '$lib/seo';
	const seo = $derived(
		page_seo(
			page.url,
			page.data as PageContent,
			PUBLIC_POCKETBASE_URL.replace(/\/$/, ''),
			page.status
		)
	);
</script>

<svelte:head>
	<title>{seo.title}</title>
	<meta name="description" content={seo.description} />
	<link rel="canonical" href={seo.canonical} />
	<meta
		name="robots"
		content={page.data.preview
			? 'noindex, nofollow'
			: seo.noindex
				? 'noindex, follow'
				: 'index, follow, max-image-preview:large'}
	/>
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="fr_CA" />
	<meta property="og:url" content={seo.canonical} />
	<meta property="og:title" content={seo.title} />
	<meta property="og:description" content={seo.description} />
	<meta name="twitter:card" content={seo.image ? 'summary_large_image' : 'summary'} />
	<meta name="twitter:title" content={seo.title} />
	<meta name="twitter:description" content={seo.description} />
	{#if seo.image}
		<meta property="og:image" content={seo.image} />
		<meta property="og:image:alt" content={seo.image_alt} />
		<meta name="twitter:image" content={seo.image} />
		<meta name="twitter:image:alt" content={seo.image_alt} />
	{/if}
	{#if !page.data.preview && seo.structured_data}
		{@html `<script type="application/ld+json">${json_ld(seo.structured_data)}</script>`}
	{/if}
</svelte:head>

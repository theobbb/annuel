<script lang="ts">
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';

	const archive_open = $derived(page.url.searchParams.get('annees') === '1');

	const current_year = $derived(page.params.year || page.data.years[0]?.id || '2026');
	const select_year_open = $derived(page.url.searchParams.get('annees') === '1');
</script>

<a
	class="flex items-center gap-px"
	href={url_query_param(page.url.href, {
		annees: select_year_open ? null : '1'
	})}
	aria-expanded={select_year_open}
	aria-controls="select-year"
	data-sveltekit-noscroll
	data-sveltekit-keepfocus
	data-sveltekit-replacestate
>
	{current_year}
	<div class="icon-[ri--expand-up-down-line]"></div>
</a>

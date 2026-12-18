<script lang="ts">
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';

	const {
		current_page,
		total_pages,
		base_url = page.url.href,
		query_param = 'page',
		label = 'Pagination',
		onpage
	}: {
		current_page: number;
		total_pages: number;
		base_url?: string;
		query_param?: string;
		label?: string;
		onpage?: (number: number) => void;
	} = $props();

	const pages = $derived(
		Array.from({ length: total_pages }, (_, i) => i + 1).filter(
			(p) => p === 1 || p === total_pages || Math.abs(p - current_page) <= 2
		)
	);

	function href(number: number) {
		return url_query_param(base_url, { [query_param]: number === 1 ? null : String(number) });
	}
	function select(event: MouseEvent, number: number) {
		if (
			!onpage ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return;
		event.preventDefault();
		onpage(number);
	}
</script>

{#if total_pages > 1}
	<nav aria-label={label} class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm uppercase">
		{#if current_page > 1}
			<a
				href={href(current_page - 1)}
				onclick={(event) => select(event, current_page - 1)}
				rel="prev"
			>
				Précédent
			</a>
		{/if}
		{#each pages as number, i}
			{#if i > 0 && number - pages[i - 1] > 1}
				<span aria-hidden="true">…</span>
			{/if}
			<a
				href={href(number)}
				onclick={(event) => select(event, number)}
				aria-label="Page {number}"
				aria-current={number === current_page ? 'page' : undefined}
				class={['-m-1.5 p-1.5', number === current_page ? 'underline' : '']}
			>
				{number}
			</a>
		{/each}
		{#if current_page < total_pages}
			<a
				href={href(current_page + 1)}
				onclick={(event) => select(event, current_page + 1)}
				rel="next">Suivant</a
			>
		{/if}
	</nav>
{/if}

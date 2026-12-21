<script lang="ts">
	import { page } from '$app/state';
	import { url_query_param } from '$lib/utils/url';

	const { label, query_param }: { label: string; query_param: string } = $props();
</script>

<div>
	<a
		class="-my-1 -mt-1.5 mr-1 flex w-fit items-center gap-1 border px-1.5 py-1 pl-1"
		href={url_query_param(page.url.href, { [query_param]: null, page: null })}
		aria-label="Retirer le filtre {label}"
	>
		<span class="icon-[clarity--close-line] shrink-0" aria-hidden="true"></span>
		{label}
	</a>
</div>

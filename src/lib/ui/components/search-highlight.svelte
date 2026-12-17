<script lang="ts">
	import { highlight_search } from '$lib/utils/search-highlight';
	const { text, query }: { text: string; query: string } = $props();
	const parts = $derived(highlight_search(text, query));
</script>

{#each parts as part}{#if part.match}<mark class="bg-transparent font-semibold text-inherit"
			>{part.text}</mark
		>{:else}{part.text}{/if}{/each}

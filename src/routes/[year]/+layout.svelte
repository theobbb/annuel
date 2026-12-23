<script lang="ts">
	import { safe_color } from '$lib/utils/safe-color';
	const { data, children } = $props();
	const { year } = $derived(data);
	const accent_color = $derived(safe_color(year?.accent_color, 'black'));
	const accent_style = $derived(`
        :root {
            --color-accent: ${accent_color};
        }
    `);
</script>

<svelte:head>
	{@html `<style>${accent_style}</style>`}
</svelte:head>

{@render children()}

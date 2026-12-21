<script lang="ts">
	import { browser } from '$app/environment';
	import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
	import type { HTMLImgAttributes } from 'svelte/elements';

	let {
		record_id,
		filename,
		collection,
		class: cx = '',
		reveal = false,
		nofade = false,
		...props
	}: {
		record_id: string;
		filename: string;
		collection: string;
		reveal?: boolean;
		nofade?: boolean;
	} & HTMLImgAttributes = $props();

	let loaded = $state(false);

	const src = $derived(`${PUBLIC_POCKETBASE_URL}/api/files/${collection}/${record_id}/${filename}`);
</script>

<img
	{src}
	loading={props.loading ?? 'lazy'}
	decoding="async"
	alt={props.alt ?? ''}
	class={[
		cx,
		'w-full object-cover transition duration-400',
		'opacity-100',
		browser && !loaded && reveal && 'translate-y-2 scale-105'
	]}
	onload={() => (loaded = true)}
	{...props}
/>

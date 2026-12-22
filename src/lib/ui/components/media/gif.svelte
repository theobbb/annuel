<script lang="ts">
	import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
	import type { HTMLImgAttributes } from 'svelte/elements';
	import ImageLoader from './image-loader.svelte';

	let {
		record_id,
		filename,
		collection,
		...props
	}: HTMLImgAttributes & {
		record_id: string;
		filename: string;
		collection: string;
		reveal?: boolean;
		aspect_ratio?: number;
	} = $props();

	const src = $derived(`${PUBLIC_POCKETBASE_URL}/api/files/${collection}/${record_id}/${filename}`);
</script>

<ImageLoader {...props} {src} />

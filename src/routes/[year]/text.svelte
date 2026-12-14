<script lang="ts">
	import { page } from '$app/state';
	const { text } = $derived(page.data.year);
</script>

<p
	class="mx-auto mt-12 max-w-195 gap-gap gap-x-gap leading-[1.2] whitespace-pre-line max-md:hidden"
>
	{text}
</p>

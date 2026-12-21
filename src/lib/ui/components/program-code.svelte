<script lang="ts">
	import type { ProgramsRecord } from '$lib/pocketbase.types';

	const { program }: { program?: ProgramsRecord } = $props();
</script>

<div class="absolute top-0 right-0 z-5">
	<div
		class=" bg-black/60 px-1 py-0.5 text-xs leading-[100%] tracking-wide text-white ring ring-foreground"
	>
		{program?.code}
	</div>
</div>

<script lang="ts">
	import { page } from '$app/state';
	import type { StudentsRecord } from '$lib/pocketbase.types';
	import FaceCard from '$lib/ui/components/face-card.svelte';

	const { students }: { students: StudentsRecord[] } = $props();

	const cols = $derived.by(() => {
		const col_1 = [];
		const col_2 = [];

		// Sort the students properly first to handle lowercase and accents
		const sortedStudents = [...students].sort((a, b) =>
			a.last_name.localeCompare(b.last_name, 'fr', { sensitivity: 'base' })
		);

		for (const student of sortedStudents) {
			// Use toUpperCase() here so 'd' is treated as 'D'
			const firstChar = student.last_name[0].toUpperCase();

			if (firstChar <= 'L') {
				col_1.push(student);
			} else {
				col_2.push(student);
			}
		}
		return [col_1, col_2];
	});

	let hovered: StudentsRecord | null = $state(null);
</script>

<div class="grid grid-cols-8 gap-y-0! text-base leading-tight [--index-w:3.9rem] md:text-lg">
	{#each cols as col}
		<div
			class="col-span-full grid grid-cols-[var(--index-w)_1fr] content-start sm:col-span-6 md:col-span-3 md:first:col-span-4 md:nth-2:-ml-(--index-w)"
		>
			{#each col as student, i}
				{#if student.last_name[0].toUpperCase() != col[i - 1]?.last_name[0].toUpperCase()}
					<div
						class="relative col-start-1 row-span-(--col-len) mr-4.5 text-right"
						style="--col-len: {col.length}"
					>
						<div class="sticky top-12 py-1 text-muted md:py-0.5">
							<div>{student.last_name[0].toUpperCase()}</div>
						</div>
					</div>
				{/if}
				<div class="col-start-2 flex border-black/20 max-md:border-b md:mr-4">
					<a
						onmouseenter={() => (hovered = student)}
						href="/{page.params.year}/finissant-es/{student.slug || student.id}"
						class={[
							'block py-1 max-md:w-full max-md:no-underline! md:py-0.5',
							hovered?.id == student.id && 'underline'
						]}
					>
						{student.last_name}, {student.first_name}
					</a>
				</div>
			{/each}
		</div>
	{/each}
	<div class="relative col-start-8 row-start-1 max-sm:hidden">
		<div class="sticky top-14 lg:top-16">
			<FaceCard student={hovered} link={Boolean(hovered)} />
		</div>
	</div>
</div>

<script lang="ts">
	import { page } from '$app/state';
	import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
	import type { SponsorsRecord } from '$lib/pocketbase.types';
	import ImageLoader from '$lib/ui/components/media/image-loader.svelte';

	const sponsors: SponsorsRecord[] = $derived(page.data.sponsors);

	const logoSrc = (s: SponsorsRecord) =>
		`${PUBLIC_POCKETBASE_URL}/api/files/sponsors/${s.id}/${s.logo}`;

	// Horizontal padding of the wall, as a fraction of its width. Sponsors never enter it;
	// only decorative bricks do (the wall's overflow-hidden clips them at the container edge).
	const PAD = 0.04;

	// Index 0 = size 1 (least prominent) ... last = most prominent.
	// Only the height is fixed per tier. Width comes from how many sponsors share the course.
	const heights = [
		'h-14 md:h-20', // size 1: smallest bricks, bottom of the wall
		'h-20 md:h-28', // size 2
		'h-28 md:h-36' // size 3: biggest bricks, top of the wall
	];

	// Higher size = more important = rendered first (top of the wall).
	const tiers = $derived.by(() => {
		const bySize = new Map<number, SponsorsRecord[]>();
		for (const sponsor of sponsors) {
			const size = Math.min(Math.max(sponsor.size || 1, 1), heights.length);
			bySize.set(size, [...(bySize.get(size) ?? []), sponsor]);
		}
		return [...bySize.entries()]
			.map(([size, children]) => ({ size, children }))
			.sort((a, b) => b.size - a.size);
	});

	// ---------- Brick geometry (all values are fractions of the wall width) ----------
	//
	// A course is an infinite row of equal bricks of width `pitch`, starting at `x0`.
	// Bricks 0..count-1 hold sponsors; every other brick is decorative and only the part
	// inside the wall is visible. Because decorative bricks take no layout space, sponsors
	// fill the padded width and bricks keep that size however many sponsors there are.

	type Side = 'left' | 'right' | null;
	type Layout = { count: number; side: Side; pitch: number; x0: number };

	// Minimum distance between two joints of adjacent courses, relative to the smaller pitch.
	const MIN_SEP = 0.2;
	// Sponsor bricks can shrink up to 30% to find a layout whose joints don't line up.
	const SCALES = Array.from({ length: 16 }, (_, i) => 1 - i * 0.02);

	// `side` = which side got one extra (decorative) brick: sponsors then sit half a brick
	// off-center, to the opposite side. The extra brick is reserved room, so pitch shrinks.
	const layoutFor = (count: number, side: Side, scale: number): Layout => {
		const pitch = (scale * (1 - 2 * PAD)) / (count + (side ? 1 : 0));
		const center = 0.5 + (side === 'right' ? -pitch / 2 : side === 'left' ? pitch / 2 : 0);
		return { count, side, pitch, x0: center - (count * pitch) / 2 };
	};

	// Vertical joints visible inside the wall
	const joints = ({ pitch, x0 }: Layout) => {
		const xs: number[] = [];
		for (let k = Math.floor(-x0 / pitch) - 1; ; k++) {
			const x = x0 + k * pitch;
			if (x >= 1) break;
			if (x > 1e-9) xs.push(x);
		}
		return xs;
	};

	// Smallest horizontal distance between a joint of `a` and a joint of `b`
	const separation = (a: Layout, b: Layout) => {
		const bs = joints(b);
		let min = Infinity;
		for (const x of joints(a)) for (const y of bs) min = Math.min(min, Math.abs(x - y));
		return min / Math.min(a.pitch, b.pitch);
	};

	const place = (count: number, above: Layout | null): Layout => {
		const centered = layoutFor(count, null, 1);
		if (!above) return centered;

		// Consecutive shifted courses alternate: right first, then left, then right...
		const shift: Side = above.side === 'right' ? 'left' : 'right';
		// Same number of sponsors as the course above: shift first, center as fallback.
		// Otherwise: center first, shift only if centering would line up joints.
		const options: Side[] = count === above.count ? [shift, null] : [null, shift];

		let best = centered;
		let bestSep = -1;
		for (const side of options) {
			// Largest bricks that still keep the joints apart win
			for (const scale of SCALES) {
				const candidate = layoutFor(count, side, scale);
				const sep = separation(above, candidate);
				if (sep >= MIN_SEP) return candidate;
				if (sep > bestSep) {
					best = candidate;
					bestSep = sep;
				}
			}
		}
		return best;
	};

	const rows = $derived.by(() => {
		let above: Layout | null = null;
		return tiers.map(({ size, children }) => {
			const layout = place(children.length, above);
			above = layout;

			// Decorative bricks: every brick touching the wall that holds no sponsor
			const first = Math.floor(-layout.x0 / layout.pitch);
			const last = Math.ceil((1 - layout.x0) / layout.pitch) - 1;
			const decorative: number[] = [];
			for (let k = first; k <= last; k++) {
				if (k < 0 || k >= children.length) decorative.push(k);
			}

			return { size, children, decorative, ...layout };
		});
	});

	const pct = (v: number) => (v * 100).toFixed(3);
	const place_brick = (x0: number, pitch: number, k: number) =>
		`left: calc(${pct(x0 + k * pitch)}% + var(--g)); width: calc(${pct(pitch)}% - 2 * var(--g));`;
</script>

<div
	class="mx-auto w-full overflow-hidden [--g:0.125rem] **:inset-ring-black/40 md:[--g:0.1875rem]"
>
	<div class="flex flex-col gap-1 md:gap-1.5">
		{#each rows as { size, children, decorative, x0, pitch } (size)}
			<div class="relative {heights[size - 1]}">
				{#each decorative as k (k)}
					<div
						aria-hidden="true"
						class="absolute top-0 h-full inset-ring"
						style={place_brick(x0, pitch, k)}
					></div>
				{/each}

				{#each children as sponsor, i (sponsor.id)}
					<svelte:element
						this={sponsor.url ? 'a' : 'div'}
						href={sponsor.url || undefined}
						target={sponsor.url ? '_blank' : undefined}
						rel={sponsor.url ? 'noopener noreferrer' : undefined}
						class={[
							'absolute top-0 flex h-full flex-col items-center justify-center inset-ring ',
							sponsor.url && 'no-hover'
						]}
						style={place_brick(x0, pitch, i)}
					>
						<div class="w-full px-1.5 pt-0.5 text-xs text-muted">
							{sponsor.name}
						</div>
						<div class="relative size-full flex-1">
							<div class="absolute inset-0 size-full px-4 py-2 pt-1 opacity-90">
								{@render logo(sponsor)}
							</div>
						</div>
					</svelte:element>
				{/each}
			</div>
		{/each}
	</div>
</div>

{#snippet logo(sponsor: SponsorsRecord)}
	<ImageLoader
		src={logoSrc(sponsor)}
		alt={sponsor.name}
		class="h-full w-full object-contain [--image-ring:transparent]"
	/>
{/snippet}

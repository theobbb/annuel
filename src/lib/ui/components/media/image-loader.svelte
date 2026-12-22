<script lang="ts">
	import type { ClassValue, HTMLImgAttributes } from 'svelte/elements';
	import { observeImage } from '$lib/utils/image-load';

	let {
		class: cx,
		style,
		image_class,
		aspect_ratio,
		reveal = false,
		src,
		srcset,
		sizes,
		width,
		height,
		alt = '',
		loading = 'lazy',
		decoding = 'async',
		...props
	}: HTMLImgAttributes & {
		image_class?: ClassValue;
		aspect_ratio?: number;
		/** Pair the fade with the portrait's existing slide and scale entrance. */
		reveal?: boolean;
	} = $props();

	const ratio = $derived(
		aspect_ratio && Number.isFinite(aspect_ratio) && aspect_ratio > 0
			? aspect_ratio
			: Number(width) > 0 && Number(height) > 0
				? Number(width) / Number(height)
				: undefined
	);

	// Recreate the image on source changes, cancelling stale decodes and restarting entrance.
	const source_key = $derived(JSON.stringify([src, srcset, sizes]));

	function watch(image: HTMLImageElement) {
		return {
			destroy: observeImage(image, (state) => {
				if (state === 'loaded' && image.dataset.state === 'loaded') {
					// A responsive srcset candidate changed without replacing this element.
					image.dataset.state = 'loading';
					void image.offsetWidth;
				}
				image.dataset.state = state;
			})
		};
	}
</script>

<div
	class={['image-loader', cx]}
	style={[ratio ? `aspect-ratio: ${ratio};` : '', style].filter(Boolean).join(';')}
>
	{#key source_key}
		<img
			{...props}
			{src}
			{srcset}
			{sizes}
			{width}
			{height}
			{alt}
			{loading}
			{decoding}
			class={['image-loader-image', image_class]}
			class:reveal
			data-state="loading"
			use:watch
		/>
	{/key}
</div>

<style>
	@layer components {
		.image-loader {
			position: relative;
			display: grid;
			width: 100%;
			min-width: 0;
			overflow: hidden;
			object-fit: cover;
		}
	}

	/* Overlay the ring so opaque artwork cannot erase the loading container's outline. */
	.image-loader::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		box-shadow: inset 0 0 0 -1px var(--image-ring, var(--color-border, currentColor));
	}

	.image-loader-image {
		display: block;
		grid-area: 1 / 1;
		min-width: 0;
		min-height: 0;
		width: 100%;
		height: 100%;
		object-fit: inherit;
		object-position: inherit;
		opacity: 0;
	}

	.image-loader-image[data-state='loaded'] {
		animation: image-fade var(--image-enter-duration, 400ms) ease-out both;
	}

	/* Separate animations let the fade and an additional entrance run together. */
	.image-loader-image.reveal[data-state='loaded'] {
		animation:
			image-fade var(--image-enter-duration, 400ms) ease-out both,
			image-reveal var(--image-enter-duration, 400ms) ease-out both;
	}

	@keyframes image-fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes image-reveal {
		from {
			transform: translateY(0.5rem) scale(1.05);
		}
		to {
			transform: translateY(0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.image-loader {
			--image-enter-duration: 1ms;
		}
	}
</style>

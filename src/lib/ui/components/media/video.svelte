<script lang="ts">
	import { onDestroy } from 'svelte';
	import Hls from 'hls.js';
	import type { ClassValue, HTMLVideoAttributes } from 'svelte/elements';

	let {
		video = $bindable(null),
		playback_id,
		loop = true,
		...props
	}: HTMLVideoAttributes & {
		video?: HTMLVideoElement | null;
		playback_id: string;
		loop?: boolean;
		class?: ClassValue;
	} = $props();

	// Request only the highest rendition from Mux — no low-quality levels in manifest
	const src = $derived(`https://stream.mux.com/${playback_id}.m3u8?max_resolution=1080p`);

	let hls: Hls | null = null;
	let is_ready = $state(false);
	let visible = $state(false);

	function load_when_visible(node: HTMLVideoElement) {
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					visible = true;
					observer.disconnect();
				}
			},
			{ rootMargin: '200px' }
		);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	function initHls() {
		if (!video) return;

		if (hls) {
			hls.destroy();
			hls = null;
		}

		// Prefer HLS.js when available — gives us quality control
		// Native HLS (Safari/iOS only — canPlayType is true in Chrome too but we skip it)
		if (Hls.isSupported()) {
			hls = new Hls({
				startLevel: 0,
				capLevelToPlayerSize: false,
				maxBufferLength: 30,
				maxMaxBufferLength: 60
			});

			hls.loadSource(src);
			hls.attachMedia(video);

			hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
				hls!.currentLevel = data.levels.length - 1;
			});
		} else if (video.canPlayType('application/vnd.apple.mpegurl')) {
			// True Safari/iOS fallback only
			video.src = src;
			video.load();
		}
	}

	$effect(() => {
		if (video && src && visible) {
			initHls();
		}
	});

	onDestroy(() => {
		if (hls) hls.destroy();
	});
</script>

<video
	bind:this={video}
	use:load_when_visible
	{loop}
	playsinline
	preload="metadata"
	controls
	poster={`https://image.mux.com/${playback_id}/thumbnail.jpg?width=1200`}
	onloadedmetadata={() => (is_ready = true)}
	{...props}
	class={[
		'w-full bg-placeholder object-contain transition-opacity duration-500 ease-out',
		'opacity-100',
		props.class
	]}
>
</video>

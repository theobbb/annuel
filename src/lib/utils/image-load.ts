/** Observe a mounted image, including loads completed before hydration. */
export function observeImage(
	image: HTMLImageElement,
	onState: (state: 'loading' | 'loaded' | 'error') => void
): () => void {
	let disposed = false;
	let revision = 0;
	let revealedSource = '';

	async function ready() {
		const source = image.currentSrc || image.src;
		if (!image.complete || !image.naturalWidth || source === revealedSource) return;
		const current = ++revision;
		try {
			await image.decode?.();
		} catch {
			// Some browsers reject decode for otherwise usable SVGs/GIFs or changed sources.
		}
		if (disposed || current !== revision || source !== (image.currentSrc || image.src)) return;
		if (!image.complete || !image.naturalWidth) return;
		revealedSource = source;
		onState('loaded');
	}

	function failed() {
		++revision;
		revealedSource = '';
		onState('error');
	}

	onState('loading');
	image.addEventListener('load', ready);
	image.addEventListener('error', failed);
	// complete is also true for broken/empty images: naturalWidth distinguishes success.
	if (image.complete) {
		if (image.naturalWidth) void ready();
		else failed();
	}
	return () => {
		disposed = true;
		++revision;
		image.removeEventListener('load', ready);
		image.removeEventListener('error', failed);
	};
}

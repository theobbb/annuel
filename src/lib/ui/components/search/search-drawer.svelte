<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { use_search } from '$lib/store/search-context.svelte';
	import { drawer_url, type DrawerHistory } from '$lib/utils/search-state';
	import SearchPanel from './search-panel.svelte';

	const { state: drawerState }: { state: DrawerHistory } = $props();
	const session = use_search();
	let dialog: HTMLDialogElement;
	let documentHeight = $state(0);
	beforeNavigate(({ type }) => {
		if (type !== 'popstate') session.remember();
	});

	onMount(() => {
		const background = document.querySelector<HTMLElement>('[data-page-background]')!;
		const html = document.documentElement;
		const backgroundStyle = background.style.cssText;
		const backgroundScroll = { x: background.scrollLeft, y: background.scrollTop };
		const overflow = html.style.overflow;
		const scrollBehavior = html.style.scrollBehavior;
		const originPath = new URL(drawerState.origin).pathname;
		background.style.position = 'fixed';
		background.style.top = '0';
		background.style.left = '0';
		background.style.width = '100%';
		background.style.height = '100%';
		background.style.overflow = 'hidden';
		background.style.scrollBehavior = 'auto';
		// Keep the page's scroll inside the frozen wrapper so sticky elements
		// retain their scroll context while the root scroll belongs to the drawer.
		background.scrollTo(drawerState.backgroundX, drawerState.backgroundY);
		html.style.overflow = 'auto';
		html.style.scrollBehavior = 'auto';
		window.scrollTo(0, 0);
		dialog.showModal();
		// Top-layer dialogs do not establish the document's scroll height.
		// Reserve their measured height in normal flow for native root scrolling.
		const measure = () => {
			documentHeight = dialog.getBoundingClientRect().height;
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(dialog);
		void tick().then(() =>
			dialog.querySelector<HTMLInputElement>('input[type="search"]')?.focus({ preventScroll: true })
		);
		return () => {
			observer.disconnect();
			dialog.close();
			background.style.cssText = backgroundStyle;
			background.scrollTo(backgroundScroll.x, backgroundScroll.y);
			html.style.overflow = overflow;
			html.style.scrollBehavior = scrollBehavior;
			if (page.url.pathname === originPath) {
				window.scrollTo(drawerState.backgroundX, drawerState.backgroundY);
				queueMicrotask(() => {
					const trigger = session.trigger?.isConnected
						? session.trigger
						: document.querySelector<HTMLElement>('[data-search-trigger]');
					trigger?.focus({ preventScroll: true });
				});
			}
		};
	});

	function click(event: MouseEvent) {
		const bounds = dialog.getBoundingClientRect();
		if (
			event.target === dialog &&
			(event.clientX < bounds.left ||
				event.clientX > bounds.right ||
				event.clientY < bounds.top ||
				event.clientY > bounds.bottom)
		) {
			session.close();
		} else if (!event.defaultPrevented && (event.target as Element).closest('a[href]')) {
			session.remember();
		}
	}
</script>

<div aria-hidden="true" style:height={`${documentHeight}px`}></div>

<dialog
	bind:this={dialog}
	id="global-search-drawer"
	aria-labelledby="search-drawer-title"
	class="search-drawer w-full px-page-x lg:w-100"
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			session.close();
		}
	}}
	oncancel={(event) => {
		event.preventDefault();
		session.close();
	}}
	onclick={click}
>
	<div class="mx-auto flex w-full flex-col">
		<SearchPanel
			params={drawerState.params}
			onchange={(params) => session.update(params)}
			href={(params) => drawer_url(drawerState.origin, params).href}
			restore_scroll={() => session.scrolls.get(drawerState.id) ?? drawerState.scroll}
			onscroll={(top) => session.scrolls.set(drawerState.id, top)}
		/>
	</div>
</dialog>

<style>
	.search-drawer {
		/* box-shadow: -8px -16px 24px -6px rgba(0, 0, 0, 0.05); */
		box-shadow: -16px -16px 24px -6px rgba(0, 0, 0, 0.2);

		position: absolute;
		inset: 0 0 auto auto;
		margin: 0;
		border: 0;

		max-width: none;
		height: auto;
		min-height: 100dvh;
		max-height: none;
		overflow: visible;
		background: var(--color-background);
		color: var(--color-foreground);
		--color-background: rgb(255, 255, 255);
		--color-foreground: #545454;
		--color-muted: rgb(0 0 0 / 0.5);
		--color-border: rgb(0 0 0 / 0.6);
		--color-placeholder: rgb(0 0 0 / 0.15);
	}
	.search-drawer::backdrop {
		background: rgb(255 255 255 / 0.8);
		backdrop-filter: saturate(60%);

		/* background: rgb(0 0 0 / 0.2); */
		/* backdrop-filter: saturate(20%); */
	}
</style>

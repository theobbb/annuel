<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Uqam from '$lib/assets/uqam.svelte';
	import { url_query_param } from '$lib/utils/url';
	import { tick } from 'svelte';
	import FooterAccessibilite from './footer-accessibilite.svelte';
	import FooterCookies from './footer-cookies.svelte';
	import FooterCredits from './footer-credits.svelte';

	const { socials } = $derived(page.data);

	const year = $derived(page.params.year || page.data.years[0]?.id || '2026');

	const links = [
		{ name: 'Accueil ', href: '/[year]' },
		{ name: 'Projets', href: '/[year]/projets' },
		{ name: 'Finissant.es', href: '/[year]/finissant-es' },
		{ name: 'Archives', href: '/archives' },
		{ name: 'Programmes', href: '/[year]/programmes' }
		// { name: 'Commanditaires', href: '/[year]#commanditaires' }
	] as const;

	const links2 = [
		{ name: 'Cookies', href: 'cookies', component: FooterCookies },
		{ name: 'Accessibilité', href: 'accessibilite', component: FooterAccessibilite },
		{ name: 'Crédits', href: 'credits', component: FooterCredits }
	] as const;

	const section = $derived(page.url.searchParams.get('footer'));
	const Section_component = $derived(
		section ? links2.find((link) => link.href == section)?.component : null
	);
	let footer: HTMLElement;
	let initialized = false;

	$effect(() => {
		const is_open = !!section;

		if (!initialized) {
			initialized = true;
			return;
		}

		tick().then(() => {
			footer?.scrollIntoView({
				behavior: 'smooth',
				block: is_open ? 'start' : 'end'
			});
		});
	});
</script>

<footer
	bind:this={footer}
	class="-mb-6- relative z-200 mx-auto space-y-4 bg-foreground/7 px-4 pt-3 pb-4 text-sm leading-relaxed max-md:w-full md:px-5 md:py-4 md:pb-4"
>
	{#if section && Section_component}
		<div class="border-b pb-12 contain-inline-size">
			<Section_component />
		</div>
	{/if}
	<div class="flex gap-8 uppercase **:border-black/20 max-md:text-[0.78rem] md:gap-6">
		<!-- <div class="flex max-md:flex-col md:hidden md:gap-6">
			{#each links as { name, href }}
				<div>
					<a
						class="block max-md:py-1"
						href={href === '/archives' ? resolve('/archives') : resolve(href, { year })}>{name}</a
					>
				</div>
			{/each}
		</div> -->
		<div class="flex max-md:flex-col md:gap-6">
			{#each socials as { url, name }}
				<div>
					<a class="block max-md:py-0.5" href={url} target="_blank">{name}</a>
				</div>
			{/each}
		</div>
		<div class="flex text-muted max-md:flex-col md:gap-6">
			{#each links2 as { name, href }}
				<div>
					<a
						class={['block max-md:py-0.5', section == href ? 'text-foreground underline' : '']}
						href={url_query_param(page.url.href, { footer: section == href ? null : href })}
						data-sveltekit-reload={false}
						data-sveltekit-keepfocus
						data-sveltekit-noscroll
					>
						{name}
					</a>
				</div>
			{/each}
		</div>
	</div>
	<div class="flex justify-between gap-x-6 gap-y-4 max-md:flex-col md:items-end">
		<div class="flex flex-1 items-end justify-between gap-x-4 border px-2 py-1.5 text-sm">
			<a href="https://maps.app.goo.gl/b5U5ATT4im1dsWRp8" target="_blank" class="leading-[110%]">
				École de design de l’UQAM <br /> 1440 Rue Sanguinet, Montréal
			</a>

			<div class="flex justify-end">
				<div class="max-w-12 md:max-w-16"><Uqam /></div>
			</div>
		</div>
		<div class=" text-[0.77rem] leading-[110%] text-muted">
			©{year} Annuel de design — Tous droits réservés
			<br />
			Les œuvres présentées demeurent la propriété <br /> de leurs auteur.rice.s respectif.ve.s
		</div>
	</div>
</footer>

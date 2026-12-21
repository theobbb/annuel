<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Uqam from '$lib/assets/uqam.svelte';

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
		{ name: 'Cookies ', href: '/[year]/cookies' },
		{ name: 'Accessibilité', href: '/[year]/accessibilite' },
		{ name: 'Crédits', href: '/[year]/credits' }
	] as const;
</script>

<footer
	class="relative z-200 flex flex-col justify-between overflow-hidden bg-background pt-4 pb-4 leading-relaxed md:pb-5"
>
	<div class="mx-auto -mb-6 space-y-8 bg-black/5 p-1 text-sm md:px-5 md:py-4">
		<div
			class="flex gap-1 uppercase **:border-black/20 max-md:grid max-md:grid-cols-3 max-md:text-[0.78rem] md:gap-4"
		>
			<div class="flex gap-1 max-md:flex-col md:hidden md:gap-6">
				{#each links as { name, href }}
					<div>
						<a
							class="block bg-white px-2 shadow-xs ring ring-black/3 max-md:py-1"
							href={resolve(href, { year })}>{name}</a
						>
					</div>
				{/each}
			</div>
			<div class="flex gap-1 max-md:flex-col md:gap-6">
				{#each socials as { url, name }}
					<div>
						<a
							class="block bg-white px-2 shadow-xs ring ring-black/3 max-md:py-1"
							href={url}
							target="_blank">{name}</a
						>
					</div>
				{/each}
			</div>
			<div class="flex gap-1 text-muted max-md:mb-16 max-md:flex-col md:gap-6">
				{#each links2 as { name, href }}
					<div>
						<a
							class="block bg-white px-2 shadow-xs ring ring-black/3 max-md:py-1"
							href={resolve(href, { year })}>{name}</a
						>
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
			<div class=" text-xs leading-[110%] text-muted">
				©{year} Annuel de design — Tous droits réservés
				<br />
				Les œuvres présentées demeurent la propriété <br /> de leurs auteur.rice.s respectif.ve.s
			</div>
		</div>
	</div>
</footer>

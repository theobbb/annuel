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
	class="-mb-6- relative z-200 mx-auto space-y-4 bg-foreground/7 px-2 pt-4 pb-4 text-sm leading-relaxed md:px-5 md:py-4 md:pb-4"
>
	<div class="flex gap-2 uppercase **:border-black/20 max-md:text-[0.78rem] md:gap-6">
		<div class="flex max-md:flex-col md:hidden md:gap-6">
			{#each links as { name, href }}
				<div>
					<a class="block max-md:py-1" href={resolve(href, { year })}>{name}</a>
				</div>
			{/each}
		</div>
		<div class="flex max-md:flex-col md:gap-6">
			{#each socials as { url, name }}
				<div>
					<a class="block max-md:py-1" href={url} target="_blank">{name}</a>
				</div>
			{/each}
		</div>
		<div class="flex text-muted max-md:flex-col md:gap-6">
			{#each links2 as { name, href }}
				<div>
					<a class="block max-md:py-1" href={resolve(href, { year })}>{name}</a>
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

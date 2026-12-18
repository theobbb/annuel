<script lang="ts">
	import { page } from '$app/state';
	import Uqam from '$lib/assets/uqam.svelte';
	import Header from '$lib/ui/components/header.svelte';

	const { programs, socials } = $derived(page.data);

	const year = $derived(page.params.year || page.data.years[0]?.id || '2026');

	const links = $derived([
		{ name: `Cookies `, href: `/${year}/cookies` },
		{ name: `Accessibilité`, href: `/${year}/accessibilite` },
		{ name: `Crédits`, href: `/${year}/credits` }
	]);
</script>

<footer
	class="relative z-200 flex flex-col justify-between overflow-hidden bg-background pt-4 pb-4 text-sm leading-relaxed md:pb-5"
>
	<div class="mx-auto flex gap-4 uppercase max-md:flex-col">
		<div class=" mx-auto flex gap-4 uppercase">
			<!-- <h2 class="mb-8">Annuel de design [<a href="/archives">{year}</a>]</h2> -->
			{#each socials as { url, name }}
				<div><a class="" href={url} target="_blank">{name}</a></div>
			{/each}
		</div>
		<div class="mt-4- mx-auto flex gap-4 text-muted uppercase max-md:mb-16">
			{#each links as { name, href }}
				<div>
					<a {href}>{name}</a>
				</div>
			{/each}
		</div>
	</div>

	<div class="grid grid-cols-[1fr_auto_1fr] items-end text-sm">
		<a href="https://maps.app.goo.gl/b5U5ATT4im1dsWRp8" target="_blank" class="leading-[115%]">
			École de design de l’UQAM <br /> 1440 Rue Sanguinet, Montréal
		</a>

		<div class="text-center leading-[110%] text-muted max-md:mt-8">
			©{year} Annuel de design — Tous droits réservés
			<br />
			Les œuvres présentées demeurent la propriété de leurs auteur.rice.s respectif.ve.s
		</div>
		<div class="flex justify-end">
			<div class="max-w-12 md:max-w-16"><Uqam /></div>
		</div>
	</div>
</footer>

<style>
	.leading-snug {
		line-height: 1.2;
	}
</style>

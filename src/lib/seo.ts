import { marked } from 'marked';
import type { ProjectsRecord, StudentsRecord, YearsRecord } from './pocketbase.types';

export const SITE_ORIGIN = 'https://annuel-design.uqam.ca';
export const SITE_NAME = 'Annuel de design';
const introduction =
	'L’exposition des finissant.es de l’École de design de l’UQAM. Découvrez leurs projets et leurs parcours.';

export function plain_text(value: string = ''): string {
	return marked
		.parse(value, { async: false })
		.replace(/<\/?(?:p|div|h[1-6]|li|ul|ol|blockquote|pre|br|hr)\b[^>]*>/gi, ' ')
		.replace(/<[^>]*>/g, '')
		.replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => {
			const point = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
			return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
		})
		.replace(
			/&(amp|quot|apos|lt|gt|nbsp|#39);/g,
			(_, entity) =>
				(
					({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', '#39': "'" }) as Record<
						string,
						string
					>
				)[entity] ?? ''
		)
		.replace(/\s+/g, ' ')
		.trim();
}

export function json_ld(value: unknown): string {
	return JSON.stringify(value)
		.replace(/</g, '\\u003c')
		.replace(/\u2028/g, '\\u2028')
		.replace(/\u2029/g, '\\u2029');
}

export function canonical_url(url: URL, total_pages = Infinity): string {
	const canonical = new URL(url.pathname, SITE_ORIGIN);
	// Pagination URLs identify separate rendered pages. Drawer, media, filters and tracking do not.
	if (
		/\/projets$/.test(url.pathname) &&
		!['programme', 'search'].some((key) => url.searchParams.get(key))
	) {
		const requested = Number(url.searchParams.get('page'));
		const number = Math.min(total_pages, requested);
		if (Number.isSafeInteger(requested) && number > 1) {
			canonical.searchParams.set('page', String(number));
			if (url.searchParams.get('vue') === 'liste') canonical.searchParams.set('vue', 'liste');
		}
	}
	return canonical.href;
}

export type PageContent = {
	year?: YearsRecord;
	student?: StudentsRecord;
	projects?: ProjectsRecord[];
	project?: ProjectsRecord & { expand?: { students?: StudentsRecord[] } };
};

export function page_seo(url: URL, data: PageContent, files_origin: string, status = 200) {
	const year = data.year?.id || data.student?.year || data.project?.year;
	// Match the collection's existing clamped pagination and its two page sizes.
	const total_pages =
		/\/projets$/.test(url.pathname) && data.projects
			? Math.max(
					1,
					Math.ceil(data.projects.length / (url.searchParams.get('vue') === 'liste' ? 24 : 50))
				)
			: Infinity;
	const canonical = canonical_url(url, total_pages);
	let title = year ? `${SITE_NAME} ${year}` : SITE_NAME;
	let description = year
		? `Découvrez les projets et les finissant.es de l’École de design de l’UQAM à l’Annuel de design ${year}, l’exposition de la relève en design.`
		: introduction;
	files_origin = files_origin.replace(/\/$/, '');
	let image = data.year?.poster
		? `${files_origin}/api/files/years/${year}/${encodeURIComponent(data.year.poster)}?thumb=1200x0`
		: undefined;
	let image_alt = `Affiche de l’Annuel de design ${year ?? ''}`.trim();
	let entity: Record<string, unknown> | undefined;
	let type = 'WebPage';
	const person = (student: StudentsRecord) => ({
		'@type': 'Person',
		name: `${student.first_name ?? ''} ${student.last_name ?? ''}`.trim(),
		url: `${SITE_ORIGIN}/${student.year || year}/finissant-es/${student.slug || student.id}`
	});
	if (data.project) {
		const project = data.project;
		title = `${project.name} — Annuel de design ${year}`;
		const authors = (project.expand?.students ?? []).map(person);
		description =
			plain_text(project.description) ||
			(authors.length
				? `${project.name}, un projet de ${authors.map((author) => author.name).join(', ')} — Annuel de design ${year}, UQAM.`
				: `${project.name}, un projet présenté à l’Annuel de design ${year} de l’École de design de l’UQAM.`);
		const file =
			project.thumbnail ||
			project.files?.find(
				(file, index) =>
					/\.(jpe?g|png|webp|avif|gif)$/i.test(file) &&
					!(project.meta_files as { mux_playback_id?: string }[] | undefined)?.[index]
						?.mux_playback_id
			);
		if (file) {
			image = `${files_origin}/api/files/projects/${project.id}/${encodeURIComponent(file)}?thumb=1200x0`;
			image_alt = project.name ?? '';
		}
		entity = {
			'@type': 'CreativeWork',
			name: project.name,
			url: canonical,
			description,
			author: authors,
			...(file ? { image } : {})
		};
	} else if (data.student) {
		const student = data.student;
		const name = person(student).name;
		title = `${name} — Annuel de design ${year}`;
		description = `${name} est finissant.e de l’École de design de l’UQAM, promotion ${year}. Découvrez ses projets.`;
		if (student.headshot) {
			image = `${files_origin}/api/files/students/${student.id}/${encodeURIComponent(student.headshot)}?thumb=1200x0`;
			image_alt = `Portrait de ${name}`;
		}
		type = 'ProfilePage';
		entity = { ...person(student), ...(student.headshot ? { image } : {}) };
	} else if (url.pathname === '/archives') {
		title = `${SITE_NAME} — Archives`;
		description =
			'Explorez les éditions de l’Annuel de design et les projets des finissant.es de l’École de design de l’UQAM.';
		type = 'CollectionPage';
	} else if (url.pathname === '/credits') {
		title = `${SITE_NAME} — Crédits`;
		description = 'Les personnes ayant contribué au site web de l’Annuel de design de l’UQAM.';
	} else if (/\/(projets|finissant-es|programmes)$/.test(url.pathname)) {
		const section = url.pathname.split('/').at(-1);
		const label =
			section === 'projets'
				? 'Projets'
				: section === 'finissant-es'
					? 'Finissant.es'
					: 'Programmes';
		title = `${label} — Annuel de design ${year}`;
		description =
			section === 'projets'
				? `Explorez les projets des finissant.es de l’École de design de l’UQAM présentés à l’Annuel de design ${year}.`
				: section === 'finissant-es'
					? `Découvrez les finissant.es de l’École de design de l’UQAM, promotion ${year}, leurs portfolios et leurs projets à l’Annuel de design.`
					: `Découvrez les programmes de l’École de design de l’UQAM et les projets de leurs finissant.es à l’Annuel de design ${year}.`;
		const number = Number(new URL(canonical).searchParams.get('page'));
		if (section === 'projets' && Number.isSafeInteger(number) && number > 1)
			title += ` — Page ${number}`;
		type = 'CollectionPage';
	}
	const noindex =
		status >= 400 || ['programme', 'filtre', 'search'].some((key) => !!url.searchParams.get(key));
	if (status >= 400) {
		title = status === 404 ? 'Page introuvable — Annuel de design' : 'Erreur — Annuel de design';
		description = 'La page demandée est indisponible.';
	}
	description =
		description.length > 170 ? description.slice(0, 167).replace(/\s+\S*$/, '') + '…' : description;
	return {
		title,
		description,
		canonical,
		image,
		image_alt,
		noindex,
		structured_data: noindex
			? undefined
			: {
					'@context': 'https://schema.org',
					'@graph': [
						{
							'@type': 'WebSite',
							'@id': `${SITE_ORIGIN}/#website`,
							url: SITE_ORIGIN,
							name: SITE_NAME,
							inLanguage: 'fr-CA'
						},
						{
							'@type': type,
							'@id': canonical,
							url: canonical,
							name: title,
							description,
							inLanguage: 'fr-CA',
							isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
							...(entity ? { mainEntity: entity } : {})
						}
					]
				}
	};
}

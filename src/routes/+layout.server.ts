import { public_data } from '$lib/server/catalog';
import type {
	GlobalsRecord,
	ProgramsRecord,
	ProgramTypesRecord,
	SocialsRecord,
	YearsRecord
} from '$lib/pocketbase.types';

export async function load({ locals }) {
	const { pocketbase, preview } = locals;
	const [years, programs, program_types, socials, globals] = await public_data('references', () =>
		Promise.all([
			pocketbase.collection('years').getFullList<YearsRecord>({
				sort: '-id',
				filter: preview ? '' : 'draft = false',
				fields: 'id,poster,video,accent_color,wall,text,posters_0,posters_1'
			}),
			pocketbase
				.collection('programs')
				.getFullList<ProgramsRecord>({ fields: 'id,code,name,type,description' }),
			pocketbase
				.collection('program_types')
				.getFullList<ProgramTypesRecord>({ sort: 'sort_order', fields: 'id,name,sort_order' }),
			pocketbase
				.collection('socials')
				.getFullList<SocialsRecord>({ sort: 'sort_order', fields: 'id,name,url' }),
			pocketbase
				.collection('globals')
				.getFirstListItem<GlobalsRecord>('', { fields: 'introduction,banner' })
		])
	);

	const program_map: Map<string, ProgramsRecord> = new Map(
		programs.map((program) => [program.id, program])
	);
	const program_type_map: Map<string, ProgramTypesRecord> = new Map(
		program_types.map((record) => [record.id, record])
	);

	const seed = Math.random();

	return {
		programs,
		program_types,
		program_type_map,
		program_map,
		socials,
		globals,
		years,
		seed,
		preview,
		preview_banner: locals.preview_banner
	};
}

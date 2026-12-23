// See https://svelte.dev/docs/kit/types#app.d.ts

import type {
	ProgramsRecord,
	ProgramStatsRecord,
	ProgramTypesRecord,
	YearsRecord
} from '$lib/pocketbase.types';

// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			preview: boolean;
			preview_banner: boolean;
			pocketbase: import('pocketbase').default;
			background: string;
			foreground_white: boolean;
		}
		interface PageData {
			preview: boolean;
			preview_banner: boolean;
			programs: ProgramsRecord[];
			program_types: ProgramTypesRecord[];
			program_map: Map<string, ProgramsRecord>;
			program_type_map: Map<string, ProgramTypesRecord>;
			program_stats: Map<string, ProgramStatsRecord>;
			years: YearsRecord[];
			member_roles_by_student?: Map<string, string[]>;
		}
		interface PageState {
			lightboxIndex?: number | null;
			lightboxOpened?: boolean;
			searchDrawer?: import('$lib/utils/search-state').DrawerHistory | null;
		}
		// interface Platform {}
	}
}

export {};

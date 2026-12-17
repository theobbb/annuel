export type SearchProject = {
	id: string;
	name: string;
	year: string;
	thumbnail: string;
	students: { id: string; first_name: string; last_name: string; year: string }[];
};

export type SearchStudent = {
	id: string;
	first_name: string;
	last_name: string;
	year: string;
	headshot: string;
	program: string;
};

export type SearchResults = {
	students: {
		page: number;
		perPage: number;
		totalItems: number;
		totalPages: number;
		items: SearchStudent[];
	};
	query: string;
	page: number;
	perPage: number;
	totalItems: number;
	totalPages: number;
	items: SearchProject[];
};

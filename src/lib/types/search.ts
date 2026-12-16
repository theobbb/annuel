export type SearchProject = {
	id: string;
	name: string;
	year: string;
	thumbnail: string;
	students: { id: string; first_name: string; last_name: string; year: string }[];
};

export type SearchResults = {
	query: string;
	page: number;
	perPage: number;
	totalItems: number;
	totalPages: number;
	items: SearchProject[];
};

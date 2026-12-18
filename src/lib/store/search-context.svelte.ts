import { getContext, setContext } from 'svelte';
import { pushState, replaceState } from '$app/navigation';
import { page } from '$app/state';
import {
	drawer_origin,
	drawer_url,
	read_search,
	type DrawerHistory,
	type SearchParams,
	type SearchResponse
} from '$lib/utils/search-state';

export class SearchSession {
	drawer = $state.raw<DrawerHistory | null>(null);
	cache = new Map<string, SearchResponse>();
	scrolls = new Map<string, number>();
	trigger: HTMLElement | null = null;
	last: SearchParams = { q: '', annee: '', page: 1, student_page: 1 };

	sync(state: App.PageState, url: URL) {
		if (state.searchDrawer !== undefined) this.drawer = state.searchDrawer;
		else if (url.searchParams.get('recherche') === '1') {
			this.drawer = {
				id: 'direct:' + url.href,
				params: read_search(url, 'recherche_'),
				origin: drawer_origin(url),
				backgroundX: 0,
				backgroundY: 0,
				scroll: 0,
				pushed: false
			};
		} else this.drawer = null;
	}

	open(trigger: HTMLElement) {
		if (this.drawer) return;
		this.trigger = trigger;
		const state: DrawerHistory = {
			id: crypto.randomUUID(),
			params: { ...this.last },
			origin: drawer_origin(new URL(window.location.href)),
			backgroundX: window.scrollX,
			backgroundY: window.scrollY,
			scroll: 0,
			pushed: true
		};
		pushState(drawer_url(state.origin, state.params), { ...page.state, searchDrawer: state });
		this.drawer = state;
	}

	update(params: SearchParams) {
		if (!this.drawer) return;
		this.last = { ...params };
		this.scrolls.set(this.drawer.id, 0);
		const state = { ...this.drawer, params, scroll: 0 };
		replaceState(drawer_url(state.origin, params), { ...page.state, searchDrawer: state });
		this.drawer = state;
	}

	remember() {
		if (!this.drawer) return;
		const state = {
			...this.drawer,
			scroll: this.scrolls.get(this.drawer.id) ?? this.drawer.scroll
		};
		replaceState(drawer_url(state.origin, state.params), { ...page.state, searchDrawer: state });
		this.drawer = state;
	}

	close() {
		if (!this.drawer) return;
		this.last = { ...this.drawer.params };
		this.remember();
		if (this.drawer.pushed) history.back();
		else {
			replaceState(this.drawer.origin, { ...page.state, searchDrawer: null });
			this.drawer = null;
		}
	}

	cache_response(key: string, response: SearchResponse) {
		if (response.search_error) return;
		this.cache.delete(key);
		this.cache.set(key, response);
		if (this.cache.size > 12) this.cache.delete(this.cache.keys().next().value!);
	}
}

const SEARCH = Symbol('search-session');
export function init_search() {
	return setContext(SEARCH, new SearchSession());
}
export function use_search() {
	return getContext<SearchSession>(SEARCH);
}

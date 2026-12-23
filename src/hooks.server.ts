import { safe_color, escape_attribute } from '$lib/utils/safe-color';
import { pocketbase } from '$lib/pocketbase';
import { preview_client } from '$lib/server/preview';
import { is_preview, preview_hostname } from '$lib/preview';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.preview = is_preview(event.url.hostname, dev);
	event.locals.preview_banner = !dev && event.url.hostname === preview_hostname;
	if (
		event.locals.preview &&
		!env.ANNUEL_PREVIEW_TOKEN &&
		!['/robots.txt', '/sitemap.xml'].includes(event.url.pathname)
	) {
		return new Response('La prévisualisation n’est pas configurée.', {
			status: 503,
			headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'private, no-store' }
		});
	}
	// A request-local client keeps preview credentials out of public requests.
	event.locals.pocketbase =
		event.locals.preview && !['/robots.txt', '/sitemap.xml'].includes(event.url.pathname)
			? preview_client()
			: pocketbase;
	event.locals.background = '';
	event.locals.foreground_white = false;

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => {
			const background = safe_color(event.locals.background);
			if (!background) return html;
			return html.replace(
				'<html',
				`<html style="--color-background: ${escape_attribute(background)}" class="${event.locals.foreground_white ? 'foreground-white' : ''}"`
			);
		}
	});
	if (event.locals.preview) {
		response.headers.set('X-Robots-Tag', 'noindex, nofollow');
		response.headers.set('Cache-Control', 'private, no-store');
	}
	return response;
};

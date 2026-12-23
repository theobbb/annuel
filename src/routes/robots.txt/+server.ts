import { SITE_ORIGIN } from '$lib/seo';
import type { RequestHandler } from './$types';

// Crawlers must be allowed to read the preview site's noindex response header.
export const GET: RequestHandler = ({ locals }) =>
	new Response(
		'User-agent: *\nAllow: /\n' + (locals.preview ? '' : `\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`),
		{ headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
	);

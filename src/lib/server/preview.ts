import PocketBase from 'pocketbase';
import { PUBLIC_POCKETBASE_URL } from '$env/static/public';
import { env } from '$env/dynamic/private';

export function preview_client(): PocketBase {
	const client = new PocketBase(PUBLIC_POCKETBASE_URL).autoCancellation(false);
	client.beforeSend = (url, options) => ({
		url,
		options: {
			...options,
			headers: { ...options.headers, 'X-Annuel-Preview': env.ANNUEL_PREVIEW_TOKEN! }
		}
	});
	return client;
}

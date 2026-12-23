export const preview_hostname = 'annuel.3xw.ca';

export function is_preview(hostname: string, development = false): boolean {
	return development || hostname === preview_hostname;
}

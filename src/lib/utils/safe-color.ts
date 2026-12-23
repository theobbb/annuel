// Only standalone color values may enter generated HTML/CSS, never declarations.
export function safe_color(value: string | undefined | null, fallback = ''): string {
	if (!value) return fallback;
	const color = value.trim();
	return /^(?:#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8}|[a-z]+|(?:rgba?|hsla?|oklch)\([\d\s.,%+\-/]+\))$/i.test(
		color
	)
		? color
		: fallback;
}

export function escape_attribute(value: string): string {
	return value.replace(
		/[&<>"']/g,
		(character) =>
			({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!
	);
}

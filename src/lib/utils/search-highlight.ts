export type HighlightPart = { text: string; match: boolean };

function normalize(text: string) {
	return text
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/œ/g, 'oe')
		.replace(/æ/g, 'ae')
		.replace(/[^\p{L}\p{N}]+/gu, ' ');
}

// Map normalized characters back to whole original graphemes. This keeps accents,
// combining characters, and ligatures intact without injecting HTML.
export function highlight_search(text: string, query: string): HighlightPart[] {
	const tokens = [...new Set(normalize(query).trim().split(' ').filter(Boolean))].slice(0, 12);
	if (!tokens.length || !text) return [{ text, match: false }];
	const chars: string[] = [];
	const spans: { start: number; end: number }[] = [];
	for (const { segment, index } of new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(
		text
	)) {
		for (const char of normalize(segment)) {
			if (char === ' ' && chars.at(-1) === ' ') {
				spans[spans.length - 1].end = index + segment.length;
				continue;
			}
			// Mapping uses UTF-16 offsets, just like String.indexOf.
			for (let i = 0; i < char.length; i++) {
				chars.push(char[i]);
				spans.push({ start: index, end: index + segment.length });
			}
		}
	}
	const ranges: { start: number; end: number }[] = [];
	for (const compact of [false, true]) {
		const mapped = spans.filter((_, i) => !compact || chars[i] !== ' ');
		const normalized = chars.filter((char) => !compact || char !== ' ').join('');
		for (const token of tokens) {
			let offset = 0;
			while ((offset = normalized.indexOf(token, offset)) !== -1) {
				ranges.push({ start: mapped[offset].start, end: mapped[offset + token.length - 1].end });
				offset += token.length;
			}
		}
	}
	ranges.sort((a, b) => a.start - b.start || a.end - b.end);
	const merged: typeof ranges = [];
	for (const range of ranges) {
		const previous = merged.at(-1);
		if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
		else merged.push({ ...range });
	}
	const parts: HighlightPart[] = [];
	let cursor = 0;
	for (const range of merged) {
		if (cursor < range.start) parts.push({ text: text.slice(cursor, range.start), match: false });
		parts.push({ text: text.slice(range.start, range.end), match: true });
		cursor = range.end;
	}
	if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
	return parts;
}

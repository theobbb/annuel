<script lang="ts">
	import { marked } from 'marked';

	const { text }: { text: string } = $props();
	const renderer = new marked.Renderer();
	const escape = (value: string) =>
		value.replace(
			/[&<>"']/g,
			(char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!
		);

	// Preserve the intentionally unstyled prose, using Marked's token API.
	renderer.heading = function ({ tokens }) {
		return this.parser.parseInline(tokens) + ' ';
	};
	renderer.blockquote = function ({ tokens }) {
		return this.parser.parse(tokens);
	};
	renderer.strong = function ({ tokens }) {
		return this.parser.parseInline(tokens);
	};
	renderer.em = function ({ tokens }) {
		return this.parser.parseInline(tokens);
	};
	renderer.codespan = ({ text }) => escape(text);
	renderer.code = ({ text }) => escape(text);
	renderer.image = () => '';
	renderer.link = function ({ href, tokens }) {
		const label = this.parser.parseInline(tokens);
		if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return label;
		return `<a href="${escape(href)}" target="_blank" rel="noopener">${label}</a>`;
	};
	// Descriptions contain Markdown, not executable HTML.
	renderer.html = () => '';
	const html = $derived(marked.parse(text, { renderer, async: false }));
</script>

<div class="prose">
	{@html html}
</div>

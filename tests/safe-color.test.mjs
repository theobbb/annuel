import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safe_color, escape_attribute } from '../src/lib/utils/safe-color.ts';

test('supported colors survive without allowing HTML or extra CSS declarations', () => {
	for (const color of [
		'#123',
		'#123456',
		'black',
		'rgb(1 2 3 / 50%)',
		'hsl(20, 30%, 40%)',
		'oklch(0.5 0.2 30)'
	])
		assert.equal(safe_color(color), color);
	for (const color of [
		'red; color: white',
		'\" onmouseover=\"bad',
		'</style><script>bad</script>',
		'url(https://example.com)',
		'var(--unsafe)'
	])
		assert.equal(safe_color(color), '');
	assert.equal(safe_color(null, 'black'), 'black');
	assert.equal(escape_attribute('\"<&'), '&quot;&lt;&amp;');
});

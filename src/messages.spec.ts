import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Every language has every message, so no page shows a gap or falls back to English halfway
// through. messages/en.json is the reference.

const keysOf = (file: string) =>
	Object.keys(JSON.parse(readFileSync(`messages/${file}`, 'utf8')) as object)
		.filter((key) => key !== '$schema')
		.sort();

const english = keysOf('en.json');
const others = readdirSync('messages').filter(
	(file) => file.endsWith('.json') && file !== 'en.json'
);

test.each(others)('%s has the same messages as en.json', (file) => {
	expect(keysOf(file)).toEqual(english);
});

test('English has messages', () => {
	expect(english.length).toBeGreaterThan(0);
});

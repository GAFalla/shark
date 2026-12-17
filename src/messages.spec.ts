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

// The English says what to do, in words that work on any device (AGENTS.md, "Text and
// languages"). Other languages follow their own conventions.
const englishMessages = Object.entries(
	JSON.parse(readFileSync('messages/en.json', 'utf8')) as Record<string, string>
).filter(([key]) => key !== '$schema');

const avoid: [RegExp, string][] = [
	[/\b(in)?valid\b/i, 'say what is wrong and what to enter, not that it is invalid'],
	[/\brequired\b/i, 'say what to enter: "Enter your name"'],
	[/\bplease\b/i, 'instructions are plain: "Try again", not "Please try again"'],
	[/\b(click|tap)(s|ped|ping)?\b/i, 'say "select" or "choose", which work on any device']
];

test.each(avoid)('no English message uses %s', (pattern, why) => {
	const found = englishMessages.filter(([, text]) => pattern.test(text)).map(([key]) => key);
	expect(found, why).toEqual([]);
});

import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Each Badge colour means one thing (AGENTS.md, "Status and colour"), and a badge is a label,
// never a link or a button. Components in ui/ and stories are left out: they show every variant.

const files = globSync('src/{routes,lib/components}/**/*.svelte').filter(
	(file) => !file.startsWith('src/lib/components/ui/')
);

const badges = files.flatMap((file) =>
	[...readFileSync(file, 'utf8').matchAll(/<Badge\b[^>]*>/g)].map((match) => ({
		file,
		tag: match[0]
	}))
);

/** The variants that have a meaning. A variant from an expression is a map of these. */
const meanings = ['default', 'secondary', 'outline', 'destructive'];

test('finds the badges', () => {
	expect(badges.length).toBeGreaterThan(0);
});

test('every badge has a colour with a meaning', () => {
	const others = badges.filter(({ tag }) => {
		const variant = /\svariant="([^"]*)"/.exec(tag)?.[1];
		return variant !== undefined && !meanings.includes(variant);
	});
	expect(others.map(({ file, tag }) => `${file}: ${tag}`)).toEqual([]);
});

test('no badge is a link or a button', () => {
	const acting = badges.filter(({ tag }) => /\s(href|onclick)=/.test(tag));
	expect(acting.map(({ file, tag }) => `${file}: ${tag}`)).toEqual([]);
});

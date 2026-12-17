import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// An Alert says whether it is urgent (AGENTS.md, "Telling people things"). The primitive gives it
// role="alert", which interrupts a screen reader; most notices are not urgent and take
// role="status", read when the reader is free. Writing the role every time makes it a choice.

const files = globSync('src/{routes,lib/components}/**/*.svelte').filter(
	(file) => !file.startsWith('src/lib/components/ui/')
);

const alerts = files.flatMap((file) =>
	[...readFileSync(file, 'utf8').matchAll(/<Alert\.Root\b[^>]*>/g)].map((match) => ({
		file,
		tag: match[0]
	}))
);

test('finds the Alerts', () => {
	expect(alerts.length).toBeGreaterThan(0);
});

test('every Alert says whether it is urgent', () => {
	expect(alerts.filter(({ tag }) => !/\srole=/.test(tag)).map(({ file }) => file)).toEqual([]);
});

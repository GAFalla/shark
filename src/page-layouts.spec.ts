import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Every signed-in page is a Page (src/lib/components/page/page.svelte), so titles, spacing, width
// and what happens on a phone are the same on all of them. See "Page layouts" in AGENTS.md.

const pages = globSync('src/routes/{(app),(staff)}/**/+page*.svelte').sort();

test('there are signed-in pages to check', () => {
	expect(pages.length).toBeGreaterThan(0);
});

test.each(pages)('%s is a Page, and leaves the title to it', (file) => {
	const source = readFileSync(file, 'utf8');
	expect(source, 'Put the content in <Page title={…}>').toMatch(/<Page\b/);
	expect(source, 'Page sets the heading and the tab').not.toMatch(/<h1\b|<title\b/);
});

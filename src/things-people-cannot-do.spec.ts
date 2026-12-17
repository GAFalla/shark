import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// A control switched off for a reason says the reason, linked to it with `aria-describedby`
// (AGENTS.md, "Things people cannot do"). The one exception is a control switched off while its
// form or action is being sent, which shows a spinner instead. Components in ui/ pass `disabled`
// through, and are left to the pages that use them.

const files = globSync('src/{routes,lib/components}/**/*.svelte').filter(
	(file) => !file.startsWith('src/lib/components/ui/')
);

/** While something is being sent: a form's `pending`, or a component's own `busy`. */
const sending = /pending|busy/;

/** The opening tag around `at`, braces and all. */
function tagAround(source: string, at: number) {
	const start = source.lastIndexOf('<', at);
	let depth = 0;
	for (let index = start; index < source.length; index++) {
		const char = source[index];
		if (char === '{') depth++;
		else if (char === '}') depth--;
		else if (char === '>' && depth === 0) return source.slice(start, index + 1);
	}
	return source.slice(start);
}

function switchedOff(file: string) {
	const source = readFileSync(file, 'utf8');
	const markup = source.replace(/<script[\s\S]*?<\/script>/g, (script) =>
		' '.repeat(script.length)
	);
	return [...markup.matchAll(/\sdisabled(=\{([^}]*)\})?(?=[\s/>])/g)].map((match) => ({
		file,
		reason: match[2] ?? 'always',
		tag: tagAround(markup, match.index)
	}));
}

const found = files.flatMap(switchedOff);

test('finds the switched-off controls', () => {
	expect(found.length).toBeGreaterThan(0);
});

test('a control switched off for a reason says it', () => {
	const unexplained = found
		.filter(({ reason, tag }) => !sending.test(reason) && !tag.includes('aria-describedby'))
		.map(({ file, reason }) => `${file}: disabled={${reason}}`);
	expect(unexplained).toEqual([]);
});

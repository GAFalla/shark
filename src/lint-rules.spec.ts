import { ESLint } from 'eslint';
import svelte from 'eslint-plugin-svelte';
import { expect, test } from 'vitest';

// eslint-plugin-svelte gains rules as Svelte replaces features: `no-at-const-tags` arrived when
// `{@const}` became legacy. New rules are rarely added to the recommended set, so an update can
// bring one that nobody switches on. This test fails until each rule is set in eslint.config.js,
// to 'error' or to 'off' with a reason.

/** One file of each kind the Svelte rules apply to, so a rule set for any of them counts. */
const files = [
	'src/routes/+layout.svelte',
	'src/lib/hooks/is-mobile.svelte.ts',
	'src/lib/components/ui/button/button.svelte'
];

// Loading the whole ESLint config takes a few seconds, more when other tests run beside it.
test(
	'every eslint-plugin-svelte rule is switched on or off on purpose',
	{ timeout: 30_000 },
	async () => {
		const eslint = new ESLint();
		const decided = new Set<string>();
		for (const file of files) {
			const config = (await eslint.calculateConfigForFile(file)) as {
				rules: Record<string, unknown>;
			};
			for (const rule of Object.keys(config.rules)) decided.add(rule);
		}

		const undecided = Object.entries(svelte.rules)
			.filter(([, rule]) => !rule.meta?.deprecated)
			.map(([name]) => `svelte/${name}`)
			.filter((rule) => !decided.has(rule));

		expect(
			undecided,
			'Set these in the Svelte rule blocks of eslint.config.js, on or off with a reason'
		).toEqual([]);
	}
);

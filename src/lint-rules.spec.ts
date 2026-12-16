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

// The rules that keep waiting and failure the same everywhere ("Waiting and failure" in
// AGENTS.md). Each is written as a selector or a pattern, which matches nothing at all if it is
// slightly wrong, so this checks that each one does report what it is for.
test.for([
	['a pending snippet', '<svelte:boundary>{#snippet pending()}{/snippet}</svelte:boundary>'],
	['a pending attribute', '<svelte:boundary pending={x}></svelte:boundary>'],
	['a pending shorthand', '<svelte:boundary {pending}></svelte:boundary>'],
	['a skeleton outside a slow section', '{#if x}<ListSkeleton />{/if}'],
	['a skeleton made by hand', '<div class="animate-pulse"></div>'],
	[
		'a skeleton made for one page',
		'<script lang="ts">import { Skeleton } from \'#lib/components/ui/skeleton/index.js\';</script>'
	]
] as const)('lint rejects %s', { timeout: 60_000 }, async ([, code]) => {
	expect(await waitingProblems(code)).toHaveLength(1);
});

test('lint accepts a skeleton in a slow section', { timeout: 60_000 }, async () => {
	const code = '<SlowSection>{#snippet skeleton()}<ListSkeleton />{/snippet}</SlowSection>';
	expect(await waitingProblems(code)).toEqual([]);
});

/** What lint says about waiting in a page with this code. */
async function waitingProblems(code: string) {
	const eslint = new ESLint();
	const [result] = await eslint.lintText(code, { filePath: 'src/routes/(app)/+page.svelte' });
	return (result?.messages ?? [])
		.map(({ message }) => message)
		.filter((message) => message.includes('SlowSection'));
}

// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook';
import tailwind from 'eslint-plugin-better-tailwindcss';

import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

/**
 * The `no-restricted-syntax` entries for `*.remote.ts` files.
 * @param {string} wrappers The wrapper names a handler may use, separated by `|`.
 */
function remoteFunctionRules(wrappers) {
	const allowed = wrappers.split('|').map((name) => `${name}(…)`);
	return [
		{
			selector: `ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > :not(CallExpression:has(> CallExpression[callee.name=/^(${wrappers})$/].arguments:last-child)).init`,
			message: `Wrap the handler in ${allowed.join(' or ')} from #lib/server/access.ts, as the last argument, so the function states who may call it.`
		},
		{
			selector:
				':matches(ExportNamedDeclaration:not(:has(> VariableDeclaration)), ExportDefaultDeclaration, ExportAllDeclaration)',
			message:
				'Export remote functions as `export const name = …` only, so the access check above can see them.'
		},
		{
			selector:
				'ImportDeclaration[source.value="$app/server"] > ImportSpecifier[imported.name="prerender"]',
			message:
				'Prerendered remote functions are public and cannot see the user. Use query(…) with a wrapper from #lib/server/access.ts instead.'
		},
		{
			selector:
				':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(authed|anonymous|admin)$/]',
			message: 'Import the wrappers from #lib/server/access.ts. Do not redefine them.'
		}
	];
}

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommendedTypeChecked,
	svelte.configs.recommended,
	/** @type {import('eslint').Linter.Config[]} */ (storybook.configs['flat/recommended']),
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: {
			parserOptions: { projectService: true },
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off',
			// A leading underscore marks an argument that is there for its type only.
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		// Svelte rules: where Svelte has replaced a feature, use the current form. Most of these are
		// not in the plugin's recommended set. See "Svelte rules" in AGENTS.md. The generated
		// components in ui/ are left as the shadcn-svelte CLI writes them.
		files: ['src/**/*.svelte', 'src/**/*.svelte.ts'],
		ignores: ['src/lib/components/ui/**'],
		rules: {
			'svelte/no-at-const-tags': 'error',
			'svelte/prefer-derived-over-derived-by': 'error',
			'svelte/no-add-event-listener': 'error',
			'svelte/no-top-level-browser-globals': 'error',
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'svelte/store',
							message:
								'Share state with a class that has $state fields, in a .svelte.ts file, or with createContext.'
						},
						{
							name: 'svelte',
							importNames: ['setContext', 'getContext', 'hasContext'],
							message: 'Use createContext from svelte, which is type-safe.'
						},
						{ name: '$app/stores', message: 'Use $app/state.' }
					]
				}
			]
		}
	},
	{
		// Design rules, part 1: Tailwind classes must exist in the theme (src/routes/layout.css).
		// The default colour palette is removed there, so `bg-blue-600` is an unknown class.
		files: ['src/**/*.svelte', 'src/**/*.ts'],
		plugins: { 'better-tailwindcss': tailwind },
		settings: { 'better-tailwindcss': { entryPoint: 'src/routes/layout.css' } },
		rules: {
			'better-tailwindcss/no-unknown-classes': 'error',
			'better-tailwindcss/no-conflicting-classes': 'error',
			'better-tailwindcss/no-duplicate-classes': 'error'
		}
	},
	{
		// Design rules, part 2: outside the component folder, use tokens and components only.
		// See the "Design rules" section of AGENTS.md.
		files: ['src/**/*.svelte'],
		ignores: ['src/lib/components/ui/**'],
		rules: {
			'better-tailwindcss/no-restricted-classes': [
				'error',
				{
					restrict: [
						{
							pattern: '^.*\\[.+\\].*$',
							message:
								'Arbitrary value "$0" bypasses the design tokens. Use a theme class, or add a token to src/routes/layout.css.'
						},
						{
							pattern: '^(?:\\S*:)?text-(?:xs|sm|base|lg|[2-9]?xl)$',
							message:
								'Use a text role instead of "$0": text-display, text-heading, text-subheading, text-body or text-caption.'
						},
						{
							pattern: '^(?:\\S*:)?shadow-(?:2xs|xs|sm|md|lg|xl|2xl)$',
							message:
								'Use an elevation role instead of "$0": shadow-raised, shadow-overlay or shadow-modal.'
						},
						{
							pattern: '^(?:\\S*:)?-?z-\\d+$',
							message:
								'Use a stacking layer instead of "$0": z-raised, z-sticky, z-overlay or z-toast.'
						},
						{
							pattern: '^(?:\\S*:)?duration-\\d+$',
							message:
								'Use a motion role instead of "$0": duration-fast, duration-base or duration-slow.'
						},
						{
							pattern:
								'^(?:\\S*:)?-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy])-(?!(?:0|px|1|2|3|4|6|8|12|16|auto|field|stack|gutter|section)$)[\\w.]+$',
							message:
								'Spacing "$0" is off the scale. Use step 0, 1, 2, 3, 4, 6, 8, 12 or 16, or a layout token (field, stack, gutter, section).'
						}
					]
				}
			],
			'svelte/no-inline-styles': ['error', { allowTransitions: true }],
			'svelte/no-restricted-html-elements': [
				'error',
				{
					elements: ['button'],
					message: 'Use Button from #lib/components/ui/button instead of a raw <button>.'
				},
				{
					elements: ['input', 'textarea'],
					message:
						'Use Input from #lib/components/ui/input (add a component with the shadcn-svelte CLI if none fits).'
				},
				{
					elements: ['label'],
					message: 'Use Label from #lib/components/ui/label instead of a raw <label>.'
				},
				{
					elements: ['select', 'option'],
					message: 'Use Select from #lib/components/ui/select instead of a raw <select>.'
				},
				{
					elements: ['dialog'],
					message: 'Use Dialog from #lib/components/ui/dialog instead of a raw <dialog>.'
				}
			],
			'no-restricted-syntax': [
				'error',
				{
					selector: 'SvelteStyleElement',
					message:
						'Do not write <style> blocks outside src/lib/components/ui. Style with theme classes instead.'
				},
				// Svelte rules that share this rule's option list, so they live here.
				{
					selector: 'SvelteDirective[kind="Class"]',
					message:
						'Use an object or array in the class attribute, e.g. class={["base", { active }]}, instead of class:.'
				},
				{
					selector: 'SvelteDirective[kind="Action"]',
					message: 'Write an attachment ({@attach …}) instead of an action (use:).'
				}
			]
		}
	},
	{
		// Access rules: every remote function states who may call it.
		// Each export must be `export const name = query|form|command(…, wrapper(handler))`, with a
		// wrapper from src/lib/server/access.ts. See "Access rules" in AGENTS.md.
		files: ['src/**/*.remote.ts'],
		rules: {
			'no-restricted-syntax': ['error', ...remoteFunctionRules('authed|anonymous|admin')],
			// Queries belong in the data layer (src/lib/server/<area>.ts), where the functions take
			// the caller as an argument and decide what that caller may touch.
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: [
								'#lib/server/db/*',
								'**/server/db/*',
								'drizzle-orm',
								'drizzle-orm/*',
								'postgres'
							],
							message:
								'Remote functions must not query the database themselves. Call a function from src/lib/server/ that takes the user as an argument.'
						}
					]
				}
			]
		}
	},
	{
		// Remote functions that live in the (admin) route group are for admins only.
		files: ['src/routes/\\(admin\\)/**/*.remote.ts'],
		rules: {
			'no-restricted-syntax': ['error', ...remoteFunctionRules('admin')]
		}
	},
	{
		// Components here are generated by the shadcn-svelte CLI. These rules misfire on the
		// generated code, and patching each file would be lost on the next CLI update.
		files: ['src/lib/components/ui/**'],
		rules: {
			'svelte/no-navigation-without-resolve': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'better-tailwindcss/no-duplicate-classes': 'off',
			// Marker classes the components use as hooks, not Tailwind utilities.
			'better-tailwindcss/no-unknown-classes': ['error', { ignore: ['cn-rtl-flip', 'toaster'] }]
		}
	}
);

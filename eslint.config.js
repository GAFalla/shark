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
				':matches(FunctionDeclaration, VariableDeclarator)[id.name=/^(authed|anonymous|staff)$/]',
			message: 'Import the wrappers from #lib/server/access.ts. Do not redefine them.'
		}
	];
}

const pendingBoundary =
	'Show a slow part of a page with SlowSection from #lib/components/loading/slow-section.svelte instead of a `pending` snippet. It also covers failure and updates. Anything else on a page is awaited, so that the server sends it.';

/** `no-restricted-syntax` entries for the app's own Svelte files. */
const appSyntaxRules = [
	{
		selector: 'SvelteStyleElement',
		message:
			'Do not write <style> blocks outside src/lib/components/ui. Style with theme classes instead.'
	},
	// Svelte rules (see AGENTS.md) that share this rule's option list.
	{
		selector: 'SvelteDirective[kind="Class"]',
		message:
			'Use an object or array in the class attribute, e.g. class={["base", { active }]}, instead of class:.'
	},
	{
		selector: 'SvelteDirective[kind="Action"]',
		message: 'Write an attachment ({@attach …}) instead of an action (use:).'
	},
	// Waiting and failure (see AGENTS.md): SlowSection is the one way to show a placeholder.
	{
		selector:
			'SvelteElement[name.name="svelte:boundary"] :matches(SvelteStartTag > SvelteAttribute[key.name="pending"], SvelteStartTag > SvelteShorthandAttribute[key.name="pending"])',
		message: pendingBoundary
	},
	{
		selector: 'SvelteElement[name.name="svelte:boundary"] > SvelteSnippetBlock[id.name="pending"]',
		message: pendingBoundary
	}
];

/**
 * A skeleton shown by hand, such as in an {#if}, instead of by SlowSection. See "Waiting and
 * failure" in AGENTS.md.
 */
const skeletonPlaceRule = {
	selector:
		'SvelteElement[kind="component"][name.name=/Skeleton$/]:not(SvelteSnippetBlock[id.name="skeleton"] SvelteElement)',
	message:
		"Put a skeleton in the `skeleton` snippet of a SlowSection (#lib/components/loading/slow-section.svelte), which also shows the section's failure and updates."
};

/**
 * An id written as a fixed string, and the attributes that point at one. A component can appear
 * twice on a page, and two elements with one id break the label or description they belong to.
 */
const fixedIdRule = {
	selector:
		'SvelteAttribute[key.name=/^(id|for|aria-labelledby|aria-describedby|aria-controls)$/]:not(:has(SvelteMustacheTag > :not(Literal, TemplateLiteral[expressions.length=0])))',
	message:
		'Build ids from $props.id(), e.g. `const uid = $props.id()` and id="{uid}-email", instead of a fixed string.'
};

/**
 * Text a visitor reads, written into the code instead of messages/en.json. See "Text and
 * languages" in AGENTS.md.
 */
const untranslatedText =
	'Put text a visitor reads in messages/en.json and use m.key() from #lib/paraglide/messages.js.';
const untranslatedTextRules = [
	{ selector: 'SvelteText[value=/[A-Za-z]/]', message: untranslatedText },
	{
		selector:
			'SvelteAttribute[key.name=/^(aria-label|aria-roledescription|aria-valuetext|alt|placeholder|title)$/] > SvelteLiteral[value=/[A-Za-z]/]',
		message: untranslatedText
	},
	{
		selector:
			'CallExpression[callee.object.name="toast"] > :matches(Literal[value=/[A-Za-z]/], TemplateLiteral)',
		message: untranslatedText
	},
	{
		selector:
			'CallExpression[callee.name=/^(error|invalid)$/] > :matches(Literal[value=/[A-Za-z]/], TemplateLiteral)',
		message: untranslatedText
	}
];

/**
 * A failed action reported with `toast.error`, which leaves out the error's reference. See "App
 * shell" in AGENTS.md.
 */
const failureToastRule = {
	selector: 'CallExpression[callee.object.name="toast"][callee.property.name="error"]',
	message:
		'Report a failed action with toastFailure(message, caught) from #lib/toast-failure.ts, which adds the reference of an unexpected error and the reason for a refusal.'
};

/** Modules Svelte or SvelteKit has replaced. */
const replacedImports = [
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
];

/** Making a skeleton for one page instead of using a shape every page shares. */
const skeletonImport = {
	regex: '/components/ui/skeleton/',
	message:
		'Use a skeleton from #lib/components/loading/ in a SlowSection. If none has the right shape, add one there, with a story that checks its height. See "Waiting and failure" in AGENTS.md.'
};

/*
 * Architecture: dependencies point inward. See "Architecture" in AGENTS.md.
 *
 * Patterns that start with `#lib` are written as `regex` or with an escaped `\#`, because in the
 * gitignore syntax these patterns use, a leading `#` starts a comment.
 */

/**
 * Reaching inside another feature, or inside the outbox, instead of importing its index.ts. The
 * outbox's index.ts only lets code record domain events; application events are its own.
 */
const featureInternals = {
	regex: '^#lib/server/([^/]+/(domain|application|infrastructure)/|outbox/(?!index\\.ts$))',
	message:
		'Import a feature, or the outbox, through its index.ts (#lib/server/<feature>/index.ts). Inside it, use relative imports.'
};

/** Use cases reaching an adapter instead of the port it implements. */
const adapters = {
	group: ['**/infrastructure/**'],
	message:
		'Use cases depend on ports (application/ports/), not on adapters. index.ts plugs the adapter in.'
};

/** What the inner layers (domain, application, shared) must not depend on. */
const outsideWorld = [
	{
		group: ['$app/*', '@sveltejs/kit', '@sveltejs/kit/*'],
		message:
			'Domain and application code does not depend on SvelteKit. Do request work in the entry point (remote function, endpoint or hook).'
	},
	{
		group: ['\\#lib/server/db/*', 'drizzle-orm', 'drizzle-orm/*', 'postgres'],
		message:
			'Only infrastructure/ talks to the database. Add a method to a port in application/ports/ and implement it there.'
	},
	{
		group: [
			'better-auth',
			'better-auth/*',
			'nodemailer',
			'\\#lib/server/auth.ts',
			'\\#lib/server/email.ts',
			'\\#lib/server/access.ts',
			'\\#lib/server/http.ts'
		],
		message:
			'Only adapters use outside services. Describe what you need as a port in application/ports/.'
	},
	{
		group: [
			'@opentelemetry/*',
			'\\#lib/server/tracing.ts',
			'\\#lib/server/metrics.ts',
			'\\#lib/server/request-metrics.ts'
		],
		message:
			'Traces and metrics are taken in adapters and entry points, never in domain or application code. See "Tracing" and "Metrics" in AGENTS.md.'
	},
	{
		group: ['\\#lib/paraglide/*'],
		message:
			'Text a visitor reads is chosen at the entry point. Inner layers throw domain errors (src/lib/server/shared/errors.ts) instead.'
	},
	featureInternals
];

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
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
			// A library update can deprecate what the code uses (SvelteKit's `invalidateAll` and
			// `json`). `pnpm check` does not report deprecations, so lint does.
			'@typescript-eslint/no-deprecated': 'error'
		}
	},
	{
		// The app logs through src/lib/server/log.ts, which writes JSON lines and keeps personal
		// data out (see "Logging" in AGENTS.md). Scripts run by hand print to the terminal.
		files: ['src/**'],
		rules: { 'no-console': 'error' }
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
		// Architecture: code outside a feature imports it through its index.ts only.
		files: ['src/**/*.ts'],
		rules: {
			'no-restricted-imports': ['error', { patterns: [featureInternals] }]
		}
	},
	{
		// Architecture: the domain depends on nothing outside itself.
		files: ['src/lib/server/*/domain/**/*.ts', 'src/lib/server/shared/**/*.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						...outsideWorld,
						{
							group: ['**/application/**', '**/infrastructure/**'],
							message: 'The domain does not depend on the application or infrastructure layers.'
						}
					]
				}
			]
		}
	},
	{
		// Architecture: use cases depend on the domain and on ports, never on adapters.
		files: ['src/lib/server/*/application/**/*.ts'],
		rules: {
			'no-restricted-imports': ['error', { patterns: [...outsideWorld, adapters] }]
		}
	},
	{
		// Architecture: commands change data through repositories only, never a read model.
		files: ['src/lib/server/*/application/commands/**/*.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						...outsideWorld,
						adapters,
						{
							group: ['**/ports/*-read-model*'],
							message:
								'Commands read what they decide on through their repository, inside their transaction. A read model may be out of date and is shaped for screens.'
						}
					]
				}
			]
		}
	},
	{
		// Architecture: queries read through read models only, and never change data.
		files: ['src/lib/server/*/application/queries/**/*.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						...outsideWorld,
						adapters,
						{
							group: ['**/ports/*-repository*'],
							message:
								'Queries read through a read model and never change data. Use a command to change something.'
						}
					]
				}
			]
		}
	},
	{
		// Every eslint-plugin-svelte rule outside its recommended set is decided here or in the next
		// block, on or off. src/lint-rules.spec.ts fails when a plugin update brings a rule that has
		// no decision, so a new rule is looked at instead of missed.
		files: ['src/**/*.svelte', 'src/**/*.svelte.ts'],
		rules: {
			// Mistakes the compiler or a browser would not stop.
			'svelte/block-lang': ['error', { script: 'ts', style: null }],
			'svelte/no-bind-value-on-checkable-inputs': 'error',
			'svelte/no-conflicting-module-names': 'error',
			'svelte/no-nested-style-tag': 'error',
			'svelte/no-target-blank': 'error',
			'svelte/valid-style-parse': 'error',
			// Off: about stores, which the project does not use (see "Svelte rules" in AGENTS.md).
			'svelte/derived-has-same-inputs-outputs': 'off',
			'svelte/no-ignored-unsubscribe': 'off',
			'svelte/prefer-destructured-store-props': 'off',
			'svelte/require-store-callbacks-use-set-param': 'off',
			'svelte/require-stores-init': 'off',
			// Off: about Svelte 4 syntax, which runes mode does not accept.
			'svelte/experimental-require-slot-types': 'off',
			'svelte/experimental-require-strict-events': 'off',
			'svelte/no-extra-reactive-curlies': 'off',
			// Off: about <style> blocks and style attributes, which only the generated components have.
			// no-unused-class-name would also report every Tailwind class.
			'svelte/consistent-selector-style': 'off',
			'svelte/no-unused-class-name': 'off',
			'svelte/prefer-style-directive': 'off',
			'svelte/require-optimized-style-attribute': 'off',
			// Off: asks for class: directives, which the Svelte rules below forbid.
			'svelte/prefer-class-directive': 'off',
			// Off: layout and length, which Prettier and review look after.
			'svelte/max-lines-per-block': 'off',
			'svelte/sort-attributes': 'off',
			'svelte/spaced-html-comment': 'off',
			// Off: lint cannot see the compiler options in vite.config.ts, so it rejects `await` in
			// components. `pnpm check` reports the compiler's warnings instead, and fails on them.
			'svelte/valid-compile': 'off',
			// Off: a raw <button> is only allowed in ui/, and the generated ones set their type.
			'svelte/button-has-type': 'off'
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
			// {@debug} is deprecated since Svelte 5.60.1; $inspect replaces it. The recommended set
			// only warns, and warnings do not fail `pnpm lint`.
			'svelte/no-at-debug-tags': 'error',
			'svelte/prefer-derived-over-derived-by': 'error',
			'svelte/no-add-event-listener': 'error',
			'svelte/no-top-level-browser-globals': 'error',
			'svelte/prefer-const': 'error',
			// Callback props are the Svelte 5 replacement for component events: onSave, not save.
			'svelte/require-event-prefix': 'error',
			// id="{uid}-email" rather than id={`${uid}-email`}.
			'svelte/prefer-attribute-interpolation': 'error',
			'no-restricted-imports': ['error', { paths: replacedImports, patterns: [skeletonImport] }]
		}
	},
	{
		// The skeletons are made here, and the stories show the parts they are made of.
		files: ['src/lib/components/loading/**/*.svelte', 'src/stories/**/*.svelte'],
		rules: { 'no-restricted-imports': ['error', { paths: replacedImports }] }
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
							pattern: '^dark:.*$',
							message:
								'"$0": the colour tokens already switch with the theme. If a colour looks wrong in dark mode, change its token in src/routes/layout.css.'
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
							pattern: '^(?:\\S*:)?animate-pulse$',
							message:
								'"$0" makes a skeleton by hand. Use one from src/lib/components/loading/ in a SlowSection.'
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
				...appSyntaxRules,
				fixedIdRule,
				failureToastRule,
				skeletonPlaceRule,
				...untranslatedTextRules
			]
		}
	},
	{
		// The same without skeletonPlaceRule: the skeletons are made of smaller ones.
		files: ['src/lib/components/loading/**/*.svelte'],
		rules: {
			'no-restricted-syntax': [
				'error',
				...appSyntaxRules,
				fixedIdRule,
				failureToastRule,
				...untranslatedTextRules
			]
		}
	},
	{
		// A story shows one component on its own, so fixed ids cannot clash. Story files cannot
		// call $props.id() in their templates either.
		files: ['src/stories/**/*.svelte'],
		rules: {
			'no-restricted-syntax': ['error', ...appSyntaxRules]
		}
	},
	{
		// Text and languages: server code that answers a visitor uses messages too. The remote
		// function blocks below repeat these rules, because a later block replaces this one's list.
		files: ['src/**/*.ts'],
		ignores: ['src/**/*.{spec,test,e2e}.ts', 'src/lib/paraglide/**'],
		rules: {
			'no-restricted-syntax': ['error', ...untranslatedTextRules]
		}
	},
	{
		// Access rules: every remote function states who may call it.
		// Each export must be `export const name = query|form|command(…, wrapper(handler))`, with a
		// wrapper from src/lib/server/access.ts. See "Access rules" in AGENTS.md.
		files: ['src/**/*.remote.ts'],
		rules: {
			'no-restricted-syntax': [
				'error',
				...remoteFunctionRules('authed|anonymous|staff'),
				...untranslatedTextRules
			],
			// Remote functions are entry points: they call a feature's use cases, which take the
			// caller as their actor and decide what that caller may touch.
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							group: [
								'\\#lib/server/db/*',
								'**/server/db/*',
								'drizzle-orm',
								'drizzle-orm/*',
								'postgres'
							],
							message:
								'Remote functions must not query the database themselves. Call a use case from #lib/server/<feature>/index.ts.'
						},
						featureInternals
					]
				}
			]
		}
	},
	{
		// Remote functions that live in the (staff) route group are for staff only.
		files: ['src/routes/\\(staff\\)/**/*.remote.ts'],
		rules: {
			'no-restricted-syntax': ['error', ...remoteFunctionRules('staff'), ...untranslatedTextRules]
		}
	},
	{
		// Components here came from the shadcn-svelte CLI and belong to this project now. These
		// rules misfire on the way they are written.
		files: ['src/lib/components/ui/**'],
		rules: {
			'svelte/no-navigation-without-resolve': 'off',
			// The linter reads a component imported from a .svelte file, and props built from one
			// (ComponentProps<typeof Calendar>), as untyped, and loses the type of some props
			// destructured from a union. svelte-check types all of these (`pnpm check`). Styles shared
			// between components live in .ts files (button-variants.ts) so code outside this folder
			// keeps these rules.
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			// Text built into a component is translated like any other.
			'no-restricted-syntax': ['error', ...untranslatedTextRules],
			'better-tailwindcss/no-duplicate-classes': 'off',
			// Marker classes the components use as hooks, not Tailwind utilities.
			'better-tailwindcss/no-unknown-classes': [
				'error',
				{ ignore: ['cn-rtl-flip', 'cn-input-otp', 'toaster'] }
			]
		}
	},
	{
		// Emails are read in mail apps, which ignore stylesheets and classes, so every style is
		// on its element; and their links are absolute addresses opened from outside the app.
		// See src/lib/server/emails/EmailLayout.svelte.
		files: ['src/lib/server/emails/**'],
		rules: {
			'svelte/no-inline-styles': 'off',
			'svelte/no-navigation-without-resolve': 'off'
		}
	}
);

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import { enhancedImages } from '@sveltejs/enhanced-img';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';

/** The Vitest project that runs the Storybook stories as tests, in one theme. */
function storybookProject(theme: 'light' | 'dark') {
	return {
		extends: true,
		plugins: [
			// The plugin will run tests for the stories defined in your Storybook config
			// See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
			storybookTest({
				configDir: path.join(import.meta.dirname, '.storybook')
			})
		],
		// Read by .storybook/preview.ts.
		define: { __STORY_THEME__: JSON.stringify(theme) },
		test: {
			name: theme === 'light' ? 'storybook' : `storybook-${theme}`,
			// Twice the default: on a clean start, as in CI, the first stories also wait for their code.
			testTimeout: 30_000,
			browser: {
				enabled: true,
				headless: true,
				provider: playwright({}),
				instances: [{ browser: 'chromium' as const }]
			}
		}
	};
}

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
	plugins: [
		svelteDevtools(),
		enhancedImages(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: {
					async: true
				}
			},
			adapter: adapter(),
			// OpenTelemetry spans for requests, hooks, remote functions and endpoints. They go nowhere
			// unless src/instrumentation.server.ts starts tracing. See src/lib/server/tracing.ts.
			tracing: { server: true },
			experimental: {
				remoteFunctions: true,
				// Preloading a page on hover also renders it ahead, so the data its components
				// await is fetched too. Without this, only `load` functions are preloaded.
				forkPreloads: true
			},
			// Content Security Policy: the page may only load code and styles from this app. SvelteKit
			// adds a nonce for each inline script and style it writes itself. Other security headers
			// are set in src/hooks.server.ts.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self'],
					// The sidebar and toast components set `style="…"` on elements. This allows those
					// attributes only, not <style> elements or scripts.
					'style-src-attr': ['unsafe-inline'],
					'img-src': ['self', 'data:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			// The language a visitor picked (a cookie), else their browser's, else English. URLs
			// carry no language, because most pages are private and not indexed.
			strategy: ['cookie', 'preferredLanguage', 'baseLocale'],
			// Real files rather than Vite-only virtual modules, so code that imports messages also
			// loads outside Vite: Better Auth's schema generator reads src/lib/server/auth.ts.
			outputStructure: 'message-modules',
			emitTsDeclarations: true
		})
	],
	test: {
		expect: {
			requireAssertions: true
		},
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [
							{
								browser: 'chromium',
								headless: true
							}
						]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.db.spec.ts']
				}
			},
			{
				// Store adapters against a real Postgres, in transactions that are rolled back.
				// Needs the database running and migrated: `pnpm test:db`.
				extends: './vite.config.ts',
				test: {
					name: 'db',
					environment: 'node',
					include: ['src/**/*.db.spec.ts'],
					// DATABASE_URL from .env. In CI it is set on the job instead.
					env: loadEnv('test', process.cwd(), 'DATABASE_URL')
				}
			},
			// Every story runs twice, once per theme, so the accessibility checks cover the contrast
			// of both palettes.
			storybookProject('light'),
			storybookProject('dark')
		]
	},
	devtools: {
		// `pnpm build:analyze` also enables DevTools for the build, so the Rolldown panel can
		// analyse it. That build keeps running to serve DevTools, so it is opt-in.
		apply: process.env.DEVTOOLS_BUILD ? 'all' : 'serve',
		clientAuth: true,
		// Oxc tooling isn't used here; hide its panel and install prompt.
		builtinDevTools: { integrations: { oxc: false } }
	}
});

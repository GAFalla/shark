import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: {
		command: 'pnpm run build && pnpm run preview',
		port: 4173,
		// The production build can take most of the default 60s on its own.
		timeout: 180_000
	},
	testMatch: '**/*.e2e.{ts,js}'
});

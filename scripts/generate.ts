// Writes the files that Vite plugins normally generate on `pnpm dev` or `pnpm build`, so that
// lint, type-check and the tests work on a fresh clone. Today that is Paraglide's output in
// src/lib/paraglide. Runs on every `pnpm install` (see "prepare" in package.json).
//
// It starts the plugins from vite.config.ts without starting a server, which produces exactly
// the files the dev server would. Paraglide's own command line cannot: it writes a different
// layout that fails type-check while there are no messages.

import { createServer } from 'vite';

const server = await createServer({
	logLevel: 'warn',
	server: { middlewareMode: true, hmr: false, ws: false },
	optimizeDeps: { noDiscovery: true, include: [] }
});

try {
	await server.pluginContainer.buildStart({});
} finally {
	await server.close();
}

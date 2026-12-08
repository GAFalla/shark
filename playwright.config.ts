import { defineConfig, devices } from '@playwright/test';
import { e2eDatabaseUrl } from './playwright/database.ts';
import { authFile, CLIENT_ADDRESS_HEADER } from './playwright/fixtures.ts';

const ci = !!process.env.CI;
const port = 4173;
const origin = `http://localhost:${port}`;

export default defineConfig({
	// Tests must not depend on each other or on running order.
	fullyParallel: true,
	// A stray `test.only` would silently skip the rest of the suite.
	forbidOnly: ci,
	retries: ci ? 2 : 0,
	// One worker per CI machine keeps runs stable. To go faster there, shard across machines.
	workers: ci ? 1 : undefined,
	// Each test has a minute, twice Playwright's default. The tests run side by side against one
	// server, and on a quiet machine the longest flows (two people, several emails, the outbox)
	// already take 20 seconds of the default 30, so any other load on the machine pushed them over.
	// A check that waits for something to appear likewise gets 10 seconds rather than 5. A test
	// that hangs still fails, only later.
	timeout: 60_000,
	expect: { timeout: 10_000 },
	// Fail the whole run in time for the reporters to still write a report.
	globalTimeout: ci ? 15 * 60 * 1000 : undefined,
	reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: origin,
		trace: 'on-first-retry'
	},
	projects: [
		{ name: 'setup', testMatch: 'playwright/*.setup.ts', teardown: 'teardown' },
		{ name: 'teardown', testMatch: 'playwright/*.teardown.ts' },
		{
			name: 'chromium',
			// Under src/ only, so copies of the repo inside it, such as Claude Code's worktrees in
			// .claude/worktrees/, are not run too.
			testMatch: 'src/**/*.e2e.{ts,js}',
			dependencies: ['setup'],
			// Tests start signed in as the shared account. See playwright/fixtures.ts.
			use: { ...devices['Desktop Chrome'], storageState: authFile }
		}
	],
	webServer: {
		// The real production server (adapter-node), started the way it runs behind a proxy, on a
		// database of its own (playwright/database.ts), which is created first if need be.
		command:
			'node scripts/e2e-database.ts && pnpm run build && node --env-file-if-exists=.env build',
		env: {
			// Wins over .env: --env-file never replaces a variable that is already set.
			DATABASE_URL: e2eDatabaseUrl(),
			PORT: String(port),
			ORIGIN: origin,
			ADDRESS_HEADER: CLIENT_ADDRESS_HEADER,
			// The mail catcher from compose.yaml. The tests read the emails back from it.
			SMTP_URL: 'smtp://localhost:1025',
			EMAIL_FROM: 'shark <no-reply@localhost>'
		},
		url: `${origin}/sign-in`,
		// Always a fresh build: a server left running would be stale and lack the settings above.
		reuseExistingServer: false,
		// The production build can take most of the default 60s on its own.
		timeout: 180_000
	}
});

// The end-to-end tests have a database of their own, beside the one `pnpm dev` uses: the same
// server, with `_e2e` after the name (local → local_e2e). The two never share rows, so the dev
// server's outbox worker cannot take the test server's events, and both can run at once.

/** The connection string for the app's own database, from the environment or `.env`. */
function appDatabaseUrl() {
	try {
		process.loadEnvFile();
	} catch (error) {
		// In CI the settings are in the environment and there is no .env.
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
	}
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error('DATABASE_URL is not set. Start the database with `pnpm db:start`.');
	return url;
}

/**
 * The connection string for the end-to-end tests' database. Inside the test server, where
 * DATABASE_URL is already this one, it stays as it is.
 */
export function e2eDatabaseUrl() {
	const url = new URL(appDatabaseUrl());
	if (!url.pathname.endsWith('_e2e')) url.pathname = `${url.pathname}_e2e`;
	return url.href;
}

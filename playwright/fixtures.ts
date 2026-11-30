import { randomInt } from 'node:crypto';
import { test as base } from '@playwright/test';
import postgres from 'postgres';

export { expect } from '@playwright/test';

/**
 * The header the test server reads each visitor's address from. playwright.config.ts passes it
 * to the server as ADDRESS_HEADER, the same setting a reverse proxy needs in production.
 */
export const CLIENT_ADDRESS_HEADER = 'x-e2e-client-address';

/** Where auth.setup.ts saves the shared account's session. Not committed. */
export const authFile = 'playwright/.auth/user.json';

/** Where auth.setup.ts saves the admin account's session. Not committed. */
export const adminFile = 'playwright/.auth/admin.json';

/** Pass to `test.use({ storageState: signedOut })` for tests about signed-out visitors. */
export const signedOut = { cookies: [], origins: [] };

/**
 * The account every test is signed in as by default. Tests share its session, so they must not
 * sign it out or change it. A test that needs to do either creates its own account.
 */
export const sharedUser = {
	name: 'Shared Tester',
	email: 'e2e-shared@example.com',
	password: 'correct-horse-battery'
};

/** An admin. Use it with `test.use({ storageState: adminFile })`. The same rules apply. */
export const adminUser = {
	name: 'Admin Tester',
	email: 'e2e-admin@example.com',
	password: 'correct-horse-battery'
};

/**
 * Import `test` from here, not from `@playwright/test`.
 *
 * It gives each test its own client address. Sign-in and sign-up are rate-limited per address,
 * so without this every test would draw on one allowance and fail once it ran out.
 */
export const test = base.extend({
	extraHTTPHeaders: async ({ extraHTTPHeaders }, use) => {
		const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
		await use({ ...extraHTTPHeaders, [CLIENT_ADDRESS_HEADER]: address });
	}
});

async function withDatabase<Result>(run: (sql: postgres.Sql) => Promise<Result>) {
	// Locally the connection string is in .env. In CI it is already in the environment.
	try {
		process.loadEnvFile();
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
	}

	const sql = postgres(process.env.DATABASE_URL!);
	try {
		return await run(sql);
	} finally {
		await sql.end();
	}
}

/** Removes an account. Its sessions, credentials and notes cascade. */
export async function deleteUser(email: string) {
	await withDatabase((sql) => sql`delete from "user" where email = ${email}`);
}

/** Gives an account the admin role, as `pnpm auth:make-admin` does. */
export async function makeAdmin(email: string) {
	await withDatabase((sql) => sql`update "user" set role = 'admin' where email = ${email}`);
}

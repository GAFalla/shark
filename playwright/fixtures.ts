import { randomInt } from 'node:crypto';
import { expect, test as base, type Page } from '@playwright/test';
import postgres from 'postgres';

export { expect };

/**
 * The header the test server reads each visitor's address from. playwright.config.ts passes it
 * to the server as ADDRESS_HEADER, the same setting a reverse proxy needs in production.
 */
export const CLIENT_ADDRESS_HEADER = 'x-e2e-client-address';

/** The local mail catcher from compose.yaml. The test server sends every email to it. */
const MAIL_API = 'http://localhost:8125/api/v1';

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

/**
 * Removes an account. Its sessions, credentials and memberships cascade, and so do the
 * workspaces it leaves empty, with their notes.
 */
export async function deleteUser(email: string) {
	await withDatabase(async (sql) => {
		await sql`delete from "user" where email = ${email}`;
		await sql`delete from organization where not exists (
			select 1 from member where member.organization_id = organization.id
		)`;
	});
}

/** Gives an account the admin role, as `pnpm auth:make-admin` does. */
export async function makeAdmin(email: string) {
	await withDatabase((sql) => sql`update "user" set role = 'admin' where email = ${email}`);
}

type MailSummary = { ID: string };

/** The emails sent to an address with this subject, newest first. */
async function findEmails(to: string, subject: string) {
	const query = encodeURIComponent(`to:"${to}" subject:"${subject}"`);
	const response = await fetch(`${MAIL_API}/search?query=${query}`);
	return ((await response.json()) as { messages: MailSummary[] }).messages;
}

/** Removes the emails an address was sent in earlier runs, so the next one found is new. */
async function clearEmails(to: string) {
	await fetch(`${MAIL_API}/search?query=${encodeURIComponent(`to:"${to}"`)}`, { method: 'DELETE' });
}

/** Waits for an email to arrive and returns the link in the newest one. */
export async function linkFromEmail(to: string, subject: string) {
	let messages: MailSummary[] = [];
	await expect
		.poll(async () => (messages = await findEmails(to, subject)).length, {
			message: `an email "${subject}" to ${to}`
		})
		.toBeGreaterThan(0);

	const response = await fetch(`${MAIL_API}/message/${messages[0].ID}`);
	const { Text } = (await response.json()) as { Text: string };
	const link = /https?:\/\/\S+/.exec(Text)?.[0];
	expect(link, 'the email should contain a link').toBeTruthy();
	return link!;
}

/** How many emails with this subject an address has been sent. */
export async function countEmails(to: string, subject: string) {
	return (await findEmails(to, subject)).length;
}

/**
 * Creates an account the way a person does: fills in the sign-up form, then follows the link
 * in the confirmation email. Ends signed in on the home page.
 */
export async function signUpAndConfirm(page: Page, account: typeof sharedUser) {
	await clearEmails(account.email);

	await page.goto('/sign-up');
	await page.getByLabel('Name').fill(account.name);
	await page.getByLabel('Email').fill(account.email);
	await page.getByLabel('Password').fill(account.password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

	await page.goto(await linkFromEmail(account.email, 'Confirm your email address'));
	await expect(page.getByText(`Signed in as ${account.name}`)).toBeVisible();
}

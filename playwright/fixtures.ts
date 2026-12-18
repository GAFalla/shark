import { randomInt } from 'node:crypto';
import { expect, test as base, type Page, type Response } from '@playwright/test';
import postgres from 'postgres';
import { v7 as newUuid } from 'uuid';
import { e2eDatabaseUrl } from './database.ts';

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

/** Where auth.setup.ts saves the staff account's session. Not committed. */
export const staffFile = 'playwright/.auth/staff.json';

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

/** A staff member. Use it with `test.use({ storageState: staffFile })`. The same rules apply. */
export const staffUser = {
	name: 'Staff Tester',
	email: 'e2e-staff@example.com',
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
	},
	page: async ({ page }, use) => {
		await use(hydrating(page));
	}
});

/**
 * Makes `page.goto` and `page.reload` wait until the page is hydrated, as the `page` of every
 * test already does. Use it on a page a test opens itself: `hydrating(await context.newPage())`.
 *
 * Until Svelte hydrates the page the server sent, its buttons and menus are there but do
 * nothing, so a click that comes too soon is lost, and on a busy machine the test then fails at
 * random. The root layout marks <body> with `data-hydrated` once it is ready.
 */
export function hydrating(page: Page) {
	const goto = page.goto.bind(page);
	const reload = page.reload.bind(page);
	page.goto = async (...args) => untilHydrated(page, await goto(...args));
	page.reload = async (...args) => untilHydrated(page, await reload(...args));
	return page;
}

async function untilHydrated(page: Page, response: Response | null) {
	// Only an HTML page hydrates; a JSON answer or a file does not.
	if (response?.headers()['content-type']?.startsWith('text/html')) {
		// Part of loading the page rather than a check, so it gets as long as a load does.
		await expect(page.locator('body'), 'the page did not hydrate').toHaveAttribute(
			'data-hydrated',
			{ timeout: 30_000 }
		);
	}
	return response;
}

/** Connects to the test server's database, which is not the one `pnpm dev` uses. */
async function withDatabase<Result>(run: (sql: postgres.Sql) => Promise<Result>) {
	const sql = postgres(e2eDatabaseUrl());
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

/** Deletes every account the tests make: all their addresses start `e2e-`. */
export async function deleteTestUsers() {
	await withDatabase(async (sql) => {
		await sql`delete from "user" where email like 'e2e-%@example.com'`;
		await sql`delete from organization where not exists (
			select 1 from member where member.organization_id = organization.id
		)`;
	});
}

/**
 * Adds `count` notes by this person to the workspace they own, "Note 1" the oldest. Their ids date
 * from the past, so they do not push other tests' notes off the first page of the staff list.
 */
export async function fillNotes(email: string, count: number) {
	await withDatabase(async (sql) => {
		const [owner] = await sql<{ id: string; organization_id: string }[]>`
			select u.id, m.organization_id from "user" u
			join member m on m.user_id = u.id and m.role = 'owner'
			where u.email = ${email} limit 1`;
		for (let n = 1; n <= count; n++) {
			await sql`insert into note (id, organization_id, author_id, text)
				values (${newUuid({ msecs: Date.UTC(2026, 0, 1, 0, n) })}, ${owner.organization_id},
					${owner.id}, ${`Note ${n}`})`;
		}
	});
}

/**
 * Adds `count` entries to the activity of the workspace an account owns, a minute apart early in
 * 2026, each saying the account invited `n@example.com`. For paging through it.
 */
export async function fillActivity(email: string, count: number) {
	await withDatabase(async (sql) => {
		const [owner] = await sql<{ id: string; name: string; organization_id: string }[]>`
			select u.id, u.name, m.organization_id from "user" u
			join member m on m.user_id = u.id and m.role = 'owner'
			where u.email = ${email} limit 1`;
		for (let n = 1; n <= count; n++) {
			await sql`insert into audit_entry
				(id, organization_id, event_id, occurred_at, actor_id, actor_name, action, subject, role)
				values (${crypto.randomUUID()}, ${owner.organization_id}, ${crypto.randomUUID()},
					${new Date(Date.UTC(2026, 0, 1, 0, n))}, ${owner.id}, ${owner.name},
					'invitation.sent', ${`${n}@example.com`}, 'member')`;
		}
	});
}

/** How many requests Better Auth has counted from this client address, as stored in Postgres. */
export async function rateLimitCount(address: string) {
	return withDatabase(async (sql) => {
		const rows = await sql<{ count: number }[]>`
			select count from rate_limit where key like ${`%${address}%`}`;
		return rows.reduce((total, row) => total + row.count, 0);
	});
}

/** Makes an account staff, as `pnpm auth:make-staff` does. */
export async function makeStaff(email: string) {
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
	await expect(
		page.getByRole('heading', { level: 1, name: `${account.name}'s workspace` })
	).toBeVisible();
}

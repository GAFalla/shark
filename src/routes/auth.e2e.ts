import { expect, test, type Page } from '@playwright/test';
import postgres from 'postgres';

// These tests share one server-side rate limit per endpoint (5 requests a minute, see
// src/lib/server/auth.ts), so they run in order and the test that exhausts it comes last.
test.describe.configure({ mode: 'serial' });

const email = `e2e-${Date.now()}@example.com`;
const password = 'correct-horse-battery';

test.afterAll(async () => {
	// Remove the account this run created. Sessions and credentials cascade.
	process.loadEnvFile();
	const sql = postgres(process.env.DATABASE_URL!);
	await sql`delete from "user" where email = ${email}`;
	await sql.end();
});

/** The URL of a remote function in auth.remote.ts, worked out from the sign-out form. */
async function remoteUrl(page: Page, name: string) {
	const action = await page.locator('form').getAttribute('action');
	// Once hydrated, the action is URL-encoded: `?/remote=<file>%2FsignOut`.
	const file = action?.match(/remote=([^/%]+)(?:\/|%2F)/i)?.[1];
	expect(file, 'the sign-out form should point at a remote function').toBeTruthy();
	return `/_app/remote/${file}/${name}`;
}

test('sign up, sign out, then sign in again', async ({ page }) => {
	await page.goto('/sign-up');
	await page.getByLabel('Name').fill('Ada Tester');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();

	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/sign-in$/);

	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByText('Email or password is incorrect.')).toBeVisible();

	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();

	// The public pages send a signed-in visitor back to the app.
	await page.goto('/sign-in');
	await expect(page).toHaveURL(/\/$/);
	await page.goto('/sign-up');
	await expect(page).toHaveURL(/\/$/);

	// A private remote function answers the signed-in user…
	const getUser = await remoteUrl(page, 'getUser');
	const asUser = await page.request.get(getUser);
	expect(await asUser.json()).toMatchObject({ type: 'result' });

	// …and refuses a caller without a session, whichever page the call claims to come from.
	// SvelteKit reports the error in the body; the HTTP status of a remote call stays 200.
	const anonymous = await page.context().browser()!.newContext();
	const claims: Record<string, string>[] = [{}, { 'x-sveltekit-pathname': '/sign-in' }];
	for (const headers of claims) {
		const response = await anonymous.request.get(new URL(getUser, page.url()).href, { headers });
		expect(await response.json()).toEqual({
			type: 'error',
			error: { status: 401, message: 'Sign in to continue.' }
		});
	}
	await anonymous.close();
});

test('shows field errors without calling the server', async ({ page }) => {
	await page.goto('/sign-up');
	await page.getByLabel('Email').fill('not-an-email');
	await page.getByLabel('Password').fill('short');
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText('Enter your name.')).toBeVisible();
	await expect(page.getByText('Enter a valid email address.')).toBeVisible();
	await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
});

test("does not serve Better Auth's own endpoints", async ({ request }) => {
	const signIn = await request.post('/api/auth/sign-in/email', { data: { email, password } });
	expect(signIn.status()).toBe(404);
	const session = await request.get('/api/auth/get-session');
	expect(session.status()).toBe(404);
});

test('limits repeated sign-in attempts', async ({ page }) => {
	await page.goto('/sign-in');
	await page.getByLabel('Email').fill('nobody@example.com');
	await page.getByLabel('Password').fill('not-the-password');

	// The limit is 5 a minute, so 6 attempts must run into it however many the tests above used.
	for (let attempt = 0; attempt < 6; attempt++) {
		await Promise.all([
			page.waitForResponse((response) => response.request().method() === 'POST'),
			page.getByRole('button', { name: 'Sign in' }).click()
		]);
	}

	await expect(page.getByText(/Too many attempts\. Try again in \d+ seconds\./)).toBeVisible();
});

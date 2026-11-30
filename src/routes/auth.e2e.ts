import { deleteUser, expect, signedOut, test } from '../../playwright/fixtures.ts';

test.describe('signed in', () => {
	test('the public pages send the visitor back to the app', async ({ page }) => {
		await page.goto('/sign-in');
		await expect(page).toHaveURL(/\/$/);
		await page.goto('/sign-up');
		await expect(page).toHaveURL(/\/$/);
	});

	test('a private remote function answers the user and refuses anyone else', async ({
		page,
		browser
	}) => {
		// Work out the URL of `getUser` in auth.remote.ts from the sign-out form beside it.
		// Once hydrated, the form's action is URL-encoded: `?/remote=<file>%2FsignOut`.
		await page.goto('/');
		const form = page.locator('form');
		await expect(form).toHaveAttribute('action', /remote=/);
		const file = (await form.getAttribute('action'))!.match(/remote=([^/%]+)(?:\/|%2F)/i)![1];
		const getUser = new URL(`/_app/remote/${file}/getUser`, page.url()).href;

		const asUser = await page.request.get(getUser);
		expect(await asUser.json()).toMatchObject({ type: 'result' });

		// A caller without a session is refused, whichever page the call claims to come from.
		// SvelteKit reports the error in the body; the HTTP status of a remote call stays 200.
		const anonymous = await browser.newContext({ storageState: signedOut });
		const claims: Record<string, string>[] = [{}, { 'x-sveltekit-pathname': '/sign-in' }];
		for (const headers of claims) {
			const response = await anonymous.request.get(getUser, { headers });
			expect(await response.json()).toEqual({
				type: 'error',
				error: { status: 401, message: 'Sign in to continue.' }
			});
		}
		await anonymous.close();
	});
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('sign up, sign out, then sign in again', async ({ page }) => {
		// This test signs out, so it uses an account of its own, not the shared one.
		const email = `e2e-${Date.now()}@example.com`;
		const password = 'correct-horse-battery';

		try {
			await page.goto('/sign-up');
			await page.getByLabel('Name').fill('Ada Tester');
			await page.getByLabel('Email').fill(email);
			await page.getByLabel('Password').fill(password);
			await page.getByRole('button', { name: 'Create account' }).click();
			await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();

			await page.getByRole('button', { name: 'Account Ada Tester' }).click();
			await page.getByRole('menuitem', { name: 'Sign out' }).click();
			await expect(page).toHaveURL(/\/sign-in$/);

			await page.getByLabel('Email').fill(email);
			await page.getByLabel('Password').fill('not-the-password');
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(page.getByText('Email or password is incorrect.')).toBeVisible();

			await page.getByLabel('Password').fill(password);
			await page.getByRole('button', { name: 'Sign in' }).click();
			await expect(page.getByText(`Signed in as Ada Tester (${email}).`)).toBeVisible();
		} finally {
			await deleteUser(email);
		}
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
		const signIn = await request.post('/api/auth/sign-in/email', {
			data: { email: 'nobody@example.com', password: 'not-the-password' }
		});
		expect(signIn.status()).toBe(404);
		const session = await request.get('/api/auth/get-session');
		expect(session.status()).toBe(404);
	});

	test('limits sign-in to 5 attempts a minute', async ({ page }) => {
		const limited = page.getByText(/Too many attempts\. Try again in \d+ seconds\./);
		const attempt = () =>
			Promise.all([
				page.waitForResponse((response) => response.request().method() === 'POST'),
				page.getByRole('button', { name: 'Sign in' }).click()
			]);

		await page.goto('/sign-in');
		await page.getByLabel('Email').fill('nobody@example.com');
		await page.getByLabel('Password').fill('not-the-password');

		for (let count = 0; count < 5; count++) await attempt();
		await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
		await expect(limited).toBeHidden();

		await attempt();
		await expect(limited).toBeVisible();
	});
});

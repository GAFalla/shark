import type { Page } from '@playwright/test';
import {
	adminFile,
	adminUser,
	authFile,
	deleteUser,
	expect,
	makeAdmin,
	sharedUser,
	test as setup
} from './fixtures.ts';

// Runs once before the tests: creates the shared accounts and saves their sessions, so tests
// start signed in without each going through the sign-in form.

async function signUp(page: Page, account: typeof sharedUser) {
	// A run that was interrupted may have left the account behind.
	await deleteUser(account.email);

	await page.goto('/sign-up');
	await page.getByLabel('Name').fill(account.name);
	await page.getByLabel('Email').fill(account.email);
	await page.getByLabel('Password').fill(account.password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText(`Signed in as ${account.name}`)).toBeVisible();
}

setup('create the shared account', async ({ page }) => {
	await signUp(page, sharedUser);
	await page.context().storageState({ path: authFile });
});

setup('create the admin account', async ({ page }) => {
	await signUp(page, adminUser);
	// The role is read from the database on every request, so the saved session picks it up.
	await makeAdmin(adminUser.email);
	await page.context().storageState({ path: adminFile });
});

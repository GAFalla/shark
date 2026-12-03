import type { Page } from '@playwright/test';
import {
	staffFile,
	staffUser,
	authFile,
	deleteUser,
	makeStaff,
	sharedUser,
	signUpAndConfirm,
	test as setup
} from './fixtures.ts';

// Runs once before the tests: creates the shared accounts and saves their sessions, so tests
// start signed in without each going through the sign-in form.

async function createAccount(page: Page, account: typeof sharedUser) {
	// A run that was interrupted may have left the account behind.
	await deleteUser(account.email);
	await signUpAndConfirm(page, account);
}

setup('create the shared account', async ({ page }) => {
	await createAccount(page, sharedUser);
	await page.context().storageState({ path: authFile });
});

setup('create the staff account', async ({ page }) => {
	await createAccount(page, staffUser);
	// The role is read from the database on every request, so the saved session picks it up.
	await makeStaff(staffUser.email);
	await page.context().storageState({ path: staffFile });
});

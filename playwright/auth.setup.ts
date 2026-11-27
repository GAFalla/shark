import { authFile, deleteUser, expect, sharedUser, test as setup } from './fixtures.ts';

// Runs once before the tests: creates the shared account and saves its session, so tests start
// signed in without each going through the sign-in form.
setup('create the shared account', async ({ page }) => {
	// A run that was interrupted may have left the account behind.
	await deleteUser(sharedUser.email);

	await page.goto('/sign-up');
	await page.getByLabel('Name').fill(sharedUser.name);
	await page.getByLabel('Email').fill(sharedUser.email);
	await page.getByLabel('Password').fill(sharedUser.password);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByText(`Signed in as ${sharedUser.name}`)).toBeVisible();

	await page.context().storageState({ path: authFile });
});

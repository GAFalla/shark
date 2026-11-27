import { expect, sharedUser, signedOut, test } from '../../playwright/fixtures.ts';

test('shows who is signed in', async ({ page }) => {
	await page.goto('/');
	await expect(
		page.getByText(`Signed in as ${sharedUser.name} (${sharedUser.email}).`)
	).toBeVisible();
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('sends the visitor to the sign-in page', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/sign-in$/);
		await expect(page.getByRole('heading', { name: 'Sign in' })).toBeAttached();
	});
});

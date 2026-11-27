import { expect, test } from '@playwright/test';

test('sends a signed-out visitor to the sign-in page', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/sign-in$/);
	await expect(page.getByRole('heading', { name: 'Sign in' })).toBeAttached();
});

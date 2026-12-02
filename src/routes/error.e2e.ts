import { expect, sharedUser, test } from '../../playwright/fixtures.ts';

test('an unknown address shows the error page with a way back', async ({ page }) => {
	const response = await page.goto('/no-such-page');
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

	await page.getByRole('link', { name: 'Go to the home page' }).click();
	await expect(page.getByText('Signed in as')).toBeVisible();
});

test('a session that ends mid-visit leads to sign-in and back to the page', async ({
	page,
	context
}) => {
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Notes' })).toBeVisible();

	// The browser loses its session cookie. The shared account's session itself is untouched.
	await context.clearCookies();

	// Moving to another page inside the app now fails to load its data.
	await page.getByRole('link', { name: 'Notes' }).click();
	await expect(page.getByRole('heading', { name: 'Your session has ended' })).toBeVisible();

	await page.getByRole('link', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fnotes$/);

	// Signing in again returns to the page the visitor was on.
	await page.getByLabel('Email').fill(sharedUser.email);
	await page.getByLabel('Password').fill(sharedUser.password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/notes$/);
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
});

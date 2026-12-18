import { expect, sharedUser, signedOut, test } from '../../playwright/fixtures.ts';

test('an unknown address shows the error page with a way back', async ({ page }) => {
	const response = await page.goto('/no-such-page');
	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	// A signed-in visitor keeps the sidebar.
	await expect(page.getByRole('link', { name: 'Notes', exact: true })).toBeVisible();

	await page.getByRole('link', { name: 'Go to the home page' }).click();
	await expect(
		page.getByRole('heading', { level: 1, name: `${sharedUser.name}'s workspace` })
	).toBeVisible();
});

test('a session that ends mid-visit leads to sign-in and back to the page', async ({
	page,
	context
}) => {
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Notes', exact: true })).toBeVisible();

	// The browser loses its session cookie. The shared account's session itself is untouched.
	await context.clearCookies();

	// Moving to another page inside the app asks the server, which sends them to sign in.
	await page.getByRole('link', { name: 'Notes', exact: true }).click();
	await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fnotes$/);

	// Signing in again returns to the page the visitor was on.
	await page.getByLabel('Email').fill(sharedUser.email);
	await page.getByLabel('Password').fill(sharedUser.password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/notes$/);
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
});

test('a form sent after the session has ended leads to sign-in and back', async ({
	page,
	context
}) => {
	await page.goto('/notes');
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	await context.clearCookies();

	// Not "could not add the note": trying again would never work.
	await page.getByLabel('New note').fill('Written after the session ended');
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fnotes$/);
	await expect(page.getByText('Could not add the note')).toBeHidden();

	await page.getByLabel('Email').fill(sharedUser.email);
	await page.getByLabel('Password').fill(sharedUser.password);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/notes$/);
	// The note was never saved, and nothing typed before the session ended is kept: whoever signs
	// in next on this tab need not be the one who typed it.
	await expect(page.getByText('Written after the session ended')).toBeHidden();
	await expect(page.getByLabel('New note')).toHaveValue('');
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('an unknown address shows the error page without the app around it', async ({ page }) => {
		// Signed out, the guard sends private addresses to sign-in; an unknown one is a 404.
		const response = await page.goto('/no-such-page');
		expect(response?.status()).toBe(404);
		await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Notes', exact: true })).toBeHidden();
	});
});

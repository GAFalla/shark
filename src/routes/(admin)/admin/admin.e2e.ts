import {
	adminFile,
	authFile,
	expect,
	sharedUser,
	signedOut,
	test
} from '../../../../playwright/fixtures.ts';

test.describe('as an admin', () => {
	test.use({ storageState: adminFile });

	test("sees every user's notes, and other users are refused the same data", async ({
		page,
		browser
	}) => {
		// An ordinary user writes a note.
		const text = `Seen by admin ${crypto.randomUUID()}`;
		const user = await browser.newContext({ storageState: authFile });
		const userPage = await user.newPage();
		await userPage.goto('/notes');
		await userPage.getByLabel('New note').fill(text);
		await userPage.getByRole('button', { name: 'Add note' }).click();
		await expect(userPage.getByText(text)).toBeVisible();

		// The admin opens the admin page from the home page. Navigating in the browser makes it
		// fetch the admin-only remote function, which gives us that function's URL.
		await page.goto('/');
		const [fetched] = await Promise.all([
			page.waitForRequest((request) => request.url().includes('/getAllNotes')),
			page.getByRole('link', { name: 'Admin' }).click()
		]);
		const note = page.locator('li', { hasText: text });
		await expect(note).toBeVisible();
		await expect(note).toContainText(sharedUser.email);

		// The same call from an ordinary user and from a signed-out visitor is refused.
		const refusals = [
			{ context: user, error: { status: 403, message: 'You do not have access to this.' } },
			{
				context: await browser.newContext({ storageState: signedOut }),
				error: { status: 401, message: 'Sign in to continue.' }
			}
		];
		for (const { context, error } of refusals) {
			const response = await context.request.get(fetched.url());
			expect(await response.json()).toEqual({ type: 'error', error });
		}
		await refusals[1].context.close();

		await userPage.getByRole('button', { name: `Delete note: ${text}` }).click();
		await expect(userPage.getByText(text)).toBeHidden();
		await user.close();
	});
});

test('an ordinary user cannot open the admin page and is not offered it', async ({ page }) => {
	const response = await page.goto('/admin');
	expect(response?.status()).toBe(403);
	// The route guard refuses before the app renders, so this is SvelteKit's built-in error page,
	// not src/routes/+error.svelte.
	await expect(page.getByText('You do not have access to this page.')).toBeVisible();

	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Notes' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Admin' })).toBeHidden();
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('the admin page sends the visitor to the sign-in page', async ({ page }) => {
		await page.goto('/admin');
		await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fadmin$/);
	});
});

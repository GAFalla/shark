import {
	authFile,
	expect,
	hydrating,
	sharedUser,
	signedOut,
	staffFile,
	test
} from '../../../../../playwright/fixtures.ts';

test.describe('as staff', () => {
	test.use({ storageState: staffFile });

	test("sees every workspace's notes, and other users are refused the same data", async ({
		page,
		browser
	}) => {
		// An ordinary user writes a note.
		const text = `Seen by staff ${crypto.randomUUID()}`;
		const user = await browser.newContext({ storageState: authFile });
		const userPage = hydrating(await user.newPage());
		await userPage.goto('/notes');
		await userPage.getByLabel('New note').fill(text);
		await userPage.getByRole('button', { name: 'Add note' }).click();
		await expect(userPage.getByText(text)).toBeVisible();

		// Staff open the page from the staff area's links. Navigating in the browser makes it fetch the
		// staff-only remote function, which gives us that function's URL.
		await page.goto('/staff/users');
		const [fetched] = await Promise.all([
			page.waitForRequest((request) => request.url().includes('/getAllNotes')),
			page.getByRole('link', { name: 'All notes', exact: true }).click()
		]);
		const note = page.getByRole('listitem').filter({ hasText: text });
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

test('an ordinary user cannot open the staff pages and is not offered them', async ({ page }) => {
	const response = await page.goto('/staff/notes');
	expect(response?.status()).toBe(403);
	// The app's error page, inside the app, so the way back is the sidebar.
	await expect(page.getByRole('heading', { name: 'No access' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'All notes', exact: true })).toBeHidden();
	await expect(page.getByRole('link', { name: 'Users', exact: true })).toBeHidden();
	expect((await page.goto('/staff/users'))?.status()).toBe(403);

	await page.getByRole('link', { name: 'Notes', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();

	// Anything but a browser asking for the page, such as its data, is refused by the route guard.
	const asJson = await page.request.get('/staff/notes', {
		headers: { accept: 'application/json' }
	});
	expect(asJson.status()).toBe(403);
	expect((await page.request.get('/staff/notes/__data.json')).status()).toBe(403);
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('a staff page sends the visitor to the sign-in page', async ({ page }) => {
		await page.goto('/staff/notes');
		await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fstaff%2Fnotes$/);
	});
});

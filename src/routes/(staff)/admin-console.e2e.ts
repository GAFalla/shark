import {
	authFile,
	expect,
	signedOut,
	staffFile,
	staffUser,
	test
} from '../../../playwright/fixtures.ts';

// The admin console: the pages for staff, about the app as a whole. These tests cover getting in
// and out, and who is refused; each page's own tests are beside it.

test.describe('as staff', () => {
	test.use({ storageState: staffFile });

	test('staff enter the admin console from the account menu, and go back to their workspace', async ({
		page
	}) => {
		await page.goto('/');
		// A workspace's sidebar leads only to the workspace's pages.
		await expect(
			page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Notes' })
		).toBeVisible();
		await expect(page.getByRole('link', { name: 'Users', exact: true })).toBeHidden();

		await page.getByRole('button', { name: `Account ${staffUser.name}` }).click();
		await page.getByRole('menuitem', { name: 'Admin console' }).click();
		await expect(page).toHaveURL(/\/staff\/users$/);
		await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();

		// The console has its own links, and nothing that belongs to a workspace.
		const consoleLinks = page.getByRole('navigation', { name: 'Admin console' });
		await expect(consoleLinks.getByRole('link', { name: 'Users' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(page.getByRole('button', { name: /Switch workspace/ })).toBeHidden();

		await page.getByRole('link', { name: /^Back to / }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('button', { name: /Switch workspace/ })).toBeVisible();
	});

	test("the console's data is refused to everyone else", async ({ page, browser }) => {
		// Navigating to the page within the app makes the browser fetch its staff-only remote
		// function, which gives us that function's URL. (A full page load renders it on the
		// server instead.)
		await page.goto('/');
		await page.getByRole('button', { name: `Account ${staffUser.name}` }).click();
		const [fetched] = await Promise.all([
			page.waitForRequest((request) => request.url().includes('/findUsers')),
			page.getByRole('menuitem', { name: 'Admin console' }).click()
		]);

		const refusals = [
			{
				storageState: authFile,
				error: { status: 403, message: 'You do not have access to this.' }
			},
			{ storageState: signedOut, error: { status: 401, message: 'Sign in to continue.' } }
		];
		for (const { storageState, error } of refusals) {
			const context = await browser.newContext({ storageState });
			const response = await context.request.get(fetched.url());
			expect(await response.json()).toEqual({ type: 'error', error });
			await context.close();
		}
	});
});

test.describe('as an ordinary user', () => {
	test.use({ storageState: authFile });

	test('the admin console is refused and not offered', async ({ page }) => {
		const response = await page.goto('/staff/users');
		expect(response?.status()).toBe(403);
		// The app's error page, inside their workspace, so the way back is the sidebar.
		await expect(page.getByRole('heading', { name: 'No access' })).toBeVisible();
		await expect(page.getByRole('button', { name: /Switch workspace/ })).toBeVisible();

		await page.getByRole('button', { name: /^Account / }).click();
		await expect(page.getByRole('menuitem', { name: 'Account' })).toBeVisible();
		await expect(page.getByRole('menuitem', { name: 'Admin console' })).toBeHidden();
		await page.keyboard.press('Escape');

		// Anything but a browser asking for the page, such as its data, is refused by the route
		// guard.
		const asJson = await page.request.get('/staff/users', {
			headers: { accept: 'application/json' }
		});
		expect(asJson.status()).toBe(403);
		expect((await page.request.get('/staff/users/__data.json')).status()).toBe(403);
	});
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('an admin page sends the visitor to the sign-in page', async ({ page }) => {
		await page.goto('/staff/users');
		await expect(page).toHaveURL(/\/sign-in\?redirectTo=%2Fstaff%2Fusers$/);
	});
});

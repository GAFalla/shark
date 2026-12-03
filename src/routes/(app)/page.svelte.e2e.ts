import { expect, sharedUser, signedOut, test } from '../../../playwright/fixtures.ts';

test('shows who is signed in', async ({ page }) => {
	await page.goto('/');
	await expect(
		page.getByText(`Signed in as ${sharedUser.name} (${sharedUser.email}).`)
	).toBeVisible();
});

test('a user works in a workspace of their own from the start', async ({ page }) => {
	await page.goto('/notes');
	const workspace = `${sharedUser.name}'s workspace`;
	await expect(page.getByText(workspace, { exact: true })).toBeVisible();
	await expect(page.getByText(`Everyone in ${workspace} can see these.`)).toBeVisible();
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('sends the visitor to the sign-in page', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/sign-in$/);
		await expect(page.getByRole('heading', { name: 'Sign in' })).toBeAttached();
	});
});

test('the sidebar links to each page and marks the current one', async ({ page }) => {
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Main' });
	await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

	await nav.getByRole('link', { name: 'Notes' }).click();
	await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	await expect(nav.getByRole('link', { name: 'Notes' })).toHaveAttribute('aria-current', 'page');
	await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
});

test('the account menu shows who is signed in', async ({ page }) => {
	await page.goto('/');
	const account = page.getByRole('button', { name: `Account ${sharedUser.name}` });
	await expect(account).toContainText(sharedUser.email);

	await account.click();
	await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('the sidebar opens from a button', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('link', { name: 'Notes' })).toBeHidden();

		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await page.getByRole('link', { name: 'Notes' }).click();
		await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
	});
});

import { randomInt } from 'node:crypto';
import {
	CLIENT_ADDRESS_HEADER,
	deleteUser,
	expect,
	hydrating,
	signedOut,
	signUpAndConfirm,
	staffFile,
	staffUser,
	test
} from '../../../../../playwright/fixtures.ts';

test.use({ storageState: staffFile });

test('staff ban someone, who is signed out and cannot sign in until unbanned', async ({
	page,
	browser
}) => {
	const id = crypto.randomUUID();
	const account = {
		name: `Rowan Tester ${id.slice(0, 8)}`,
		email: `e2e-banned-${id}@example.com`,
		password: 'correct-horse-battery'
	};
	// The person being banned, in a browser of their own, with an address of their own for the
	// sign-in rate limit.
	const theirs = await browser.newContext({
		storageState: signedOut,
		extraHTTPHeaders: { [CLIENT_ADDRESS_HEADER]: `10.${randomInt(256)}.${randomInt(256)}.9` }
	});
	const theirPage = hydrating(await theirs.newPage());
	const signIn = async () => {
		await theirPage.getByLabel('Email').fill(account.email);
		await theirPage.getByLabel('Password').fill(account.password);
		await theirPage.getByRole('button', { name: 'Sign in' }).click();
	};

	try {
		await signUpAndConfirm(theirPage, account);

		await page.goto('/staff/users');
		await page.getByLabel('Search by name or email').fill(account.email);
		await page.getByRole('button', { name: 'Search' }).click();
		await expect(page).toHaveURL(new RegExp(`q=${encodeURIComponent(account.email)}`));
		const row = page.getByRole('row').filter({ hasText: account.email });
		const actions = row.getByRole('button', { name: `Actions for ${account.name}` });

		// A ban needs a reason.
		await actions.click();
		await page.getByRole('menuitem', { name: 'Ban…' }).click();
		const dialog = page.getByRole('dialog', { name: `Ban ${account.name}?` });
		await dialog.getByRole('button', { name: 'Ban', exact: true }).click();
		await expect(dialog.getByText('Give a reason for the ban.')).toBeVisible();
		await dialog.getByLabel('Reason').fill('Sent spam');
		await dialog.getByRole('button', { name: 'Ban', exact: true }).click();
		await expect(page.getByText(`${account.name} is banned and signed out`)).toBeVisible();
		await expect(row.getByText('Banned', { exact: true })).toBeVisible();
		await expect(row).toContainText('Banned: Sent spam');

		// Their session is over, and signing in again says why it fails.
		await theirPage.reload();
		await expect(theirPage).toHaveURL(/\/sign-in/);
		await signIn();
		await expect(theirPage.getByText('This account is suspended.')).toBeVisible();

		await actions.click();
		await page.getByRole('menuitem', { name: 'Unban' }).click();
		await expect(page.getByText(`${account.name} can sign in again`)).toBeVisible();
		await expect(row.getByText('Banned', { exact: true })).toBeHidden();
		await expect(row).not.toContainText('Sent spam');

		await signIn();
		await expect(theirPage.getByText(`Signed in as ${account.name}`)).toBeVisible();
	} finally {
		await theirs.close();
		await deleteUser(account.email);
	}
});

test('staff are not offered a ban for themselves or other staff', async ({ page }) => {
	await page.goto(`/staff/users?q=${encodeURIComponent(staffUser.email)}`);
	const row = page.getByRole('row').filter({ hasText: staffUser.email });
	await expect(row).toContainText(`${staffUser.name} (you)`);
	await expect(row).toContainText('Staff');
	await expect(row.getByRole('button')).toHaveCount(0);
});

test('a search that finds nobody says so', async ({ page }) => {
	const nobody = `nobody-${crypto.randomUUID()}`;
	await page.goto(`/staff/users?q=${nobody}`);
	await expect(page.getByText('No one found')).toBeVisible();
	await expect(page.getByLabel('Search by name or email')).toHaveValue(nobody);
});

test('staff mode swaps the sidebar to the staff pages, and back to the page they left', async ({
	page
}) => {
	await page.goto('/notes');
	const staffMode = page.getByRole('switch', { name: 'Staff area' });
	await expect(staffMode).toHaveAttribute('aria-checked', 'false');
	// The sidebar leads only to the workspace's pages.
	const sidebar = page.getByRole('navigation', { name: 'Main' });
	await expect(sidebar.getByRole('link', { name: 'Notes', exact: true })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Users', exact: true })).toBeHidden();

	await staffMode.click();
	await expect(page).toHaveURL(/\/staff\/users$/);
	await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
	await expect(staffMode).toHaveAttribute('aria-checked', 'true');

	// The sidebar now leads only to the staff pages, and has no workspace switcher.
	const staffLinks = page.getByRole('navigation', { name: 'Staff' });
	await expect(staffLinks.getByRole('link', { name: 'Users' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
	await expect(page.getByRole('button', { name: /Switch workspace/ })).toBeHidden();
	await staffLinks.getByRole('link', { name: 'All notes' }).click();
	await expect(page.getByRole('heading', { name: 'All notes' })).toBeVisible();

	// Turning it off goes back to the workspace page they were on.
	await staffMode.click();
	await expect(page).toHaveURL(/\/notes$/);
	await expect(staffMode).toHaveAttribute('aria-checked', 'false');
	await expect(page.getByRole('button', { name: /Switch workspace/ })).toBeVisible();
});

test('a staff page reached by its address is in staff mode', async ({ page }) => {
	await page.goto('/staff/notes');
	await expect(page.getByRole('switch', { name: 'Staff area' })).toHaveAttribute(
		'aria-checked',
		'true'
	);
	// With nowhere remembered to go back to, turning it off goes to the workspace's home page.
	await page.getByRole('switch', { name: 'Staff area' }).click();
	await expect(page).toHaveURL(/\/$/);
});

import {
	deleteUser,
	expect,
	linkFromEmail,
	signedOut,
	signUpAndConfirm,
	test
} from '../../../../playwright/fixtures.ts';

// An account of its own: the test changes its password and email, then deletes it.
test.use({ storageState: signedOut });

test('a person renames themselves, changes password and email, then deletes their account', async ({
	page
}) => {
	const id = crypto.randomUUID();
	const account = {
		name: 'Avery Account',
		email: `e2e-account-${id}@example.com`,
		password: 'correct-horse-battery'
	};
	const newEmail = `e2e-account-new-${id}@example.com`;
	const newPassword = 'battery-staple-horse';
	const accountMenu = page.getByRole('button', { name: /^Account / });

	try {
		await signUpAndConfirm(page, account);
		await accountMenu.click();
		await page.getByRole('menuitem', { name: 'Account' }).click();
		await expect(page.getByRole('heading', { name: 'Account', level: 1 })).toBeVisible();

		// Name: shown everywhere straight away.
		await page.getByRole('textbox', { name: 'Name' }).fill('Avery Renamed');
		await page.getByRole('button', { name: 'Save name' }).click();
		await expect(page.getByText('Name saved')).toBeVisible();
		await expect(accountMenu).toContainText('Avery Renamed');

		// Password: the current one is checked first.
		await page.getByLabel('Current password').fill('not-my-password');
		await page.getByLabel('New password').fill(newPassword);
		await page.getByRole('button', { name: 'Change password' }).click();
		await expect(page.getByText('That is not your current password.')).toBeVisible();
		await page.getByLabel('Current password').fill(account.password);
		await page.getByLabel('New password').fill(newPassword);
		await page.getByRole('button', { name: 'Change password' }).click();
		await expect(page.getByText('Password changed.')).toBeVisible();
		// They are told by email, with a way to reset it if it was not them.
		expect(await linkFromEmail(account.email, 'Your password was changed')).toMatch(
			/\/forgot-password$/
		);

		// Email: the current address approves, then the new one confirms.
		await page.getByLabel('New email address').fill(newEmail);
		await page.getByRole('button', { name: 'Send link' }).click();
		await expect(page.getByText(`Check ${account.email} for a link`)).toBeVisible();
		await page.goto(await linkFromEmail(account.email, 'Approve changing your email address'));
		await expect(page.getByRole('status').filter({ hasText: 'Change approved' })).toBeVisible();
		await page.goto(await linkFromEmail(newEmail, 'Confirm your new email address'));
		await expect(page.getByText('Your email address has changed.')).toBeVisible();
		await expect(page.getByText(`You sign in with ${newEmail}.`)).toBeVisible();

		// Deleting needs the password, which is now the new one.
		await page.getByRole('button', { name: 'Delete account' }).click();
		const dialog = page.getByRole('alertdialog');
		await dialog.getByLabel('Password').fill(account.password);
		await dialog.getByRole('button', { name: 'Delete account' }).click();
		await expect(dialog.getByText('That is not your current password.')).toBeVisible();
		await dialog.getByLabel('Password').fill(newPassword);
		await dialog.getByRole('button', { name: 'Delete account' }).click();
		await expect(page.getByText('Your account has been deleted.')).toBeVisible();

		// The account is gone: signing in with it fails.
		await page.getByLabel('Email').fill(newEmail);
		await page.getByLabel('Password').fill(newPassword);
		await page.getByRole('button', { name: 'Sign in' }).click();
		await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
	} finally {
		await deleteUser(account.email);
		await deleteUser(newEmail);
	}
});

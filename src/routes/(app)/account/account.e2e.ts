import {
	authFile,
	deleteUser,
	expect,
	linkFromEmail,
	sharedUser,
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

test('deleting an account forgets what was typed, for whoever uses the tab next', async ({
	page
}) => {
	const account = {
		name: 'Dana Deleted',
		email: `e2e-account-deleted-${crypto.randomUUID()}@example.com`,
		password: 'correct-horse-battery'
	};
	const notes = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Notes' });

	try {
		await signUpAndConfirm(page, account);

		// Typed and never sent: a note.
		await notes.click();
		await page.getByLabel('New note').fill('Not for the next person');

		await page.getByRole('button', { name: /^Account / }).click();
		await page.getByRole('menuitem', { name: 'Account' }).click();
		await page.getByRole('button', { name: 'Delete account' }).click();
		const dialog = page.getByRole('alertdialog');
		await dialog.getByLabel('Password').fill(account.password);
		await dialog.getByRole('button', { name: 'Delete account' }).click();
		await expect(page.getByText('Your account has been deleted.')).toBeVisible();

		// Someone else signs in on the same tab, and moves around the app without reloading it.
		await page.getByLabel('Email').fill(sharedUser.email);
		await page.getByLabel('Password').fill(sharedUser.password);
		await page.getByRole('button', { name: 'Sign in' }).click();
		await notes.click();
		await expect(page.getByLabel('New note')).toHaveValue('');
	} finally {
		await deleteUser(account.email);
	}
});

test.describe('a name changed but not saved', () => {
	// The shared account is safe here: nothing is saved.
	test.use({ storageState: authFile });

	test('asks before leaving, and leaving puts back the saved name', async ({ page }) => {
		await page.goto('/account');
		const name = page.getByRole('textbox', { name: 'Name' });
		const saved = await name.inputValue();
		await name.fill('Not Saved Yet');

		const notes = page
			.getByRole('navigation', { name: 'Main' })
			.getByRole('link', { name: 'Notes' });
		await notes.click();
		const asking = page.getByRole('alertdialog', { name: 'Leave without saving?' });
		await expect(asking).toBeVisible();
		// Staying is the safe answer, so it is where focus starts.
		await expect(asking.getByRole('button', { name: 'Stay' })).toBeFocused();
		await asking.getByRole('button', { name: 'Stay' }).click();
		await expect(asking).toBeHidden();
		await expect(page).toHaveURL(/\/account$/);
		await expect(name).toHaveValue('Not Saved Yet');

		await notes.click();
		await asking.getByRole('button', { name: 'Leave without saving' }).click();
		await expect(page).toHaveURL(/\/notes$/);

		// Back on the page, the field shows the name as saved, as everyone else sees it…
		await page.getByRole('button', { name: /^Account / }).click();
		await page.getByRole('menuitem', { name: 'Account' }).click();
		await expect(name).toHaveValue(saved);
		// …and there is nothing left to ask about.
		await notes.click();
		await expect(page).toHaveURL(/\/notes$/);
		await expect(asking).toBeHidden();
	});
});

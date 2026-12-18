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

		// The page shows what is saved; each change is made in a dialog.
		const changing = page.getByRole('dialog');

		// Name: shown everywhere straight away.
		await page.getByRole('button', { name: 'Change name' }).click();
		await expect(changing.getByLabel('Name')).toHaveValue(account.name);
		await changing.getByLabel('Name').fill('Avery Renamed');
		await changing.getByRole('button', { name: 'Save name' }).click();
		await expect(page.getByText('Name saved')).toBeVisible();
		await expect(changing).toBeHidden();
		await expect(
			page.getByRole('main').getByRole('listitem').filter({ hasText: 'Avery Renamed' })
		).toBeVisible();
		await expect(accountMenu).toContainText('Avery Renamed');

		// Password: the current one is checked first, and the dialog stays open to try again.
		await page.getByRole('main').getByRole('button', { name: 'Change password' }).click();
		await changing.getByLabel('Current password').fill('not-my-password');
		await changing.getByLabel('New password').fill(newPassword);
		await changing.getByRole('button', { name: 'Change password' }).click();
		await expect(changing.getByText('That is not your current password.')).toBeVisible();
		await changing.getByLabel('Current password').fill(account.password);
		await changing.getByLabel('New password').fill(newPassword);
		await changing.getByRole('button', { name: 'Change password' }).click();
		await expect(page.getByText('Password changed.')).toBeVisible();
		await expect(changing).toBeHidden();
		// They are told by email, with a way to reset it if it was not them.
		expect(await linkFromEmail(account.email, 'Your password was changed')).toMatch(
			/\/forgot-password$/
		);

		// Email: the current address approves, then the new one confirms.
		await page.getByRole('button', { name: 'Change email address' }).click();
		await changing.getByLabel('New email address').fill(newEmail);
		await changing.getByRole('button', { name: 'Send link' }).click();
		await expect(page.getByText(`Check ${account.email} for a link`)).toBeVisible();
		await page.goto(await linkFromEmail(account.email, 'Approve changing your email address'));
		await expect(page.getByRole('status').filter({ hasText: 'Change approved' })).toBeVisible();
		await page.goto(await linkFromEmail(newEmail, 'Confirm your new email address'));
		await expect(page.getByText('Your email address has changed.')).toBeVisible();
		await expect(
			page.getByRole('main').getByRole('listitem').filter({ hasText: newEmail })
		).toBeVisible();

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
		await expect(
			page.getByText(
				'Check your email address and password. If you have forgotten the password, set a new one.'
			)
		).toBeVisible();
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
	const notes = page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name: 'Notes', exact: true });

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

test.describe('a change started in a dialog and not saved', () => {
	// The shared account is safe here: nothing is saved.
	test.use({ storageState: authFile });

	test('closing the dialog forgets it, without asking', async ({ page }) => {
		await page.goto('/account');
		const changing = page.getByRole('dialog');

		await page.getByRole('button', { name: 'Change name' }).click();
		await changing.getByLabel('Name').fill('Not Saved Yet');
		await changing.getByRole('button', { name: 'Cancel' }).click();
		await expect(changing).toBeHidden();
		await expect(page.getByRole('alertdialog')).toBeHidden();
		// Next time it opens with the name as saved.
		await page.getByRole('button', { name: 'Change name' }).click();
		await expect(changing.getByLabel('Name')).toHaveValue(sharedUser.name);
		await page.keyboard.press('Escape');
		await expect(changing).toBeHidden();

		// A refused password goes too, along with what was said about it.
		await page.getByRole('main').getByRole('button', { name: 'Change password' }).click();
		await changing.getByLabel('Current password').fill('not-my-password');
		await changing.getByLabel('New password').fill('a-brand-new-password');
		await changing.getByRole('button', { name: 'Change password' }).click();
		await expect(changing.getByText('That is not your current password.')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(changing).toBeHidden();
		await page.getByRole('main').getByRole('button', { name: 'Change password' }).click();
		await expect(changing.getByLabel('Current password')).toHaveValue('');
		await expect(changing.getByLabel('New password')).toHaveValue('');
		await expect(changing.getByText('That is not your current password.')).toBeHidden();
	});

	test('a save that fails keeps the dialog open, and the page shows what is saved', async ({
		page
	}) => {
		await page.goto('/account');
		await page.route(
			(url) => url.pathname.startsWith('/_app/remote/'),
			(route) =>
				route.request().method() === 'POST'
					? route.fulfill({ status: 500, body: 'Server down' })
					: route.continue()
		);
		const changing = page.getByRole('dialog');
		await page.getByRole('button', { name: 'Change name' }).click();
		await changing.getByLabel('Name').fill('Not Saved Yet');
		await changing.getByRole('button', { name: 'Save name' }).click();
		await expect(page.getByText('Could not save your name')).toBeVisible();
		await expect(changing.getByLabel('Name')).toHaveValue('Not Saved Yet');

		await changing.getByRole('button', { name: 'Cancel' }).click();
		await expect(
			page.getByRole('main').getByRole('listitem').filter({ hasText: 'Change name' })
		).toContainText(sharedUser.name);
		await expect(page.getByText('Not Saved Yet')).toBeHidden();
	});
});

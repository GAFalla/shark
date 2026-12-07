import {
	deleteUser,
	expect,
	fillActivity,
	signedOut,
	signUpAndConfirm,
	test
} from '../../../../playwright/fixtures.ts';

// An account of its own, so its workspace's activity is only what the test puts there.
test.use({ storageState: signedOut });

test('the activity pages back through older entries and forward again', async ({ page }) => {
	const account = {
		name: 'Paige Turner',
		email: `e2e-activity-${crypto.randomUUID()}@example.com`,
		password: 'correct-horse-battery'
	};
	const rows = page.getByRole('row');
	const newer = page.getByRole('link', { name: 'Newer' });
	const older = page.getByRole('link', { name: 'Older' });

	try {
		await signUpAndConfirm(page, account);
		// 55 entries dated earlier, after the workspace being created today: two pages of 50.
		await fillActivity(account.email, 55);
		await page.goto('/activity');

		// The newest first, a header row and 50 entries, and only a way to older ones.
		await expect(rows).toHaveCount(51);
		await expect(page.getByText(`${account.name} created the workspace`)).toBeVisible();
		await expect(page.getByText('invited 55@example.com')).toBeVisible();
		await expect(newer).toBeHidden();

		await older.click();
		await expect(page).toHaveURL(/\/activity\?before=/);
		await expect(rows).toHaveCount(7);
		await expect(page.getByText('invited 1@example.com')).toBeVisible();
		await expect(older).toBeHidden();

		await newer.click();
		await expect(page).toHaveURL(/\/activity\?after=/);
		await expect(rows).toHaveCount(51);
		await expect(page.getByText('invited 55@example.com')).toBeVisible();
		await expect(newer).toBeHidden();
	} finally {
		await deleteUser(account.email);
	}
});

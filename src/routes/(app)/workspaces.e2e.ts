import {
	deleteUser,
	expect,
	signedOut,
	signUpAndConfirm,
	test
} from '../../../playwright/fixtures.ts';

// A user of their own, because switching workspace changes the session every page shares.
test.use({ storageState: signedOut });

test('a user creates a workspace, and each workspace keeps its own notes', async ({ page }) => {
	const account = {
		name: 'Switcher Tester',
		email: `e2e-switcher-${crypto.randomUUID()}@example.com`,
		password: 'correct-horse-battery'
	};
	const personal = `${account.name}'s workspace`;
	const note = `Only in Side project ${crypto.randomUUID()}`;
	const switcher = page.getByRole('button', { name: /Switch workspace/ });

	try {
		await signUpAndConfirm(page, account);
		await expect(switcher).toContainText(personal);

		await switcher.click();
		await page.getByRole('menuitem', { name: 'New workspace' }).click();
		await page.getByLabel('Name').fill('Side project');
		await page.getByRole('button', { name: 'Create workspace' }).click();
		await expect(page.getByText('Workspace created')).toBeVisible();
		await expect(switcher).toContainText('Side project');

		await page.goto('/notes');
		await expect(page.getByText('Everyone in Side project can see these.')).toBeVisible();
		await page.getByLabel('New note').fill(note);
		await page.getByRole('button', { name: 'Add note' }).click();
		await expect(page.getByText(note)).toBeVisible();

		// Back in their own workspace, the note is not there.
		await switcher.click();
		await page.getByRole('menuitemradio', { name: personal }).click();
		await expect(switcher).toContainText(personal);
		await expect(page.getByText(`Everyone in ${personal} can see these.`)).toBeVisible();
		await expect(page.getByText(note)).toBeHidden();

		// And in Side project it is, after a reload too.
		await switcher.click();
		await page.getByRole('menuitemradio', { name: 'Side project' }).click();
		await expect(page.getByText(note)).toBeVisible();
		await page.reload();
		await expect(page.getByText(note)).toBeVisible();
	} finally {
		await deleteUser(account.email);
	}
});

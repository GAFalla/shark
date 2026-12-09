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
		// The note shows before it is saved, and the form empties once it is: wait for that.
		await expect(page.getByText('Note added')).toBeVisible();

		// A note typed and not added belongs to this workspace: switching asks first…
		await page.getByLabel('New note').fill('Half a thought');
		await switcher.click();
		await page.getByRole('menuitemradio', { name: personal }).click();
		const asking = page.getByRole('alertdialog', { name: 'Leave without saving?' });
		// Staying is the safe answer, so it is where focus starts.
		await expect(asking.getByRole('button', { name: 'Stay' })).toBeFocused();
		await asking.getByRole('button', { name: 'Stay' }).click();
		await expect(switcher).toContainText('Side project');
		await expect(page.getByLabel('New note')).toHaveValue('Half a thought');

		// …and going on forgets it. Back in their own workspace, the note is not there.
		await switcher.click();
		await page.getByRole('menuitemradio', { name: personal }).click();
		await asking.getByRole('button', { name: 'Leave without saving' }).click();
		await expect(switcher).toContainText(personal);
		await expect(page.getByLabel('New note')).toHaveValue('');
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

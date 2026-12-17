import type { Page } from '@playwright/test';
import { expect, test } from '../../playwright/fixtures.ts';

// What the stories cannot check, because it needs the whole page: how it moves, how it starts,
// and what it is made of once every component is in place.

/** How much a dialog grows as it opens: 0.95 to 1, unless motion is reduced. */
async function openingScale(page: Page) {
	await page.goto('/account');
	await page.getByRole('button', { name: 'Change name' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	return dialog.evaluate((element) =>
		getComputedStyle(element).getPropertyValue('--tw-enter-scale').trim()
	);
}

test('dialogs grow as they open', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	expect(await openingScale(page)).toBe('.95');
});

test('with less motion asked for, dialogs fade in without growing', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await openingScale(page)).toBe('1');
});

test('the first Tab offers to skip past the sidebar to the page', async ({ page }) => {
	await page.goto('/notes');
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'Skip to content' });
	await expect(skip).toBeFocused();
	await expect(skip).toBeVisible();

	await page.keyboard.press('Enter');
	await expect(page.getByRole('main')).toBeFocused();
	// The next Tab is in the page, not back in the sidebar.
	await page.keyboard.press('Tab');
	await expect(page.getByRole('main').locator(':focus')).toHaveCount(1);
});

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, signedOut, staffFile, test } from '../../playwright/fixtures.ts';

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

// Every page, put together, in both themes, checked by axe against WCAG 2.2 AA as each story is.
// That includes the size of what can be clicked: at least 24 by 24 pixels, or room around it
// (2.5.8, axe's target-size).

const signedIn = ['/', '/notes', '/members', '/activity', '/account', '/no-such-page'];
const forStaff = ['/staff/users', '/staff/notes'];
const signedOutPages = ['/sign-in', '/sign-up', '/forgot-password'];

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

/** What axe finds against WCAG 2.2 AA, as one line each. */
async function violations(page: Page) {
	const { violations: found } = await new AxeBuilder({ page }).withTags(wcag).analyze();
	return found.map(
		({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(' ')).join(', ')}`
	);
}

async function checkPage(page: Page, path: string) {
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme });
		await page.goto(path);
		await expect(page.locator('h1')).toBeVisible();
		expect(await violations(page), `${path} in ${colorScheme}`).toEqual([]);
	}
}

for (const path of signedIn) {
	test(`${path} meets WCAG 2.2 AA`, async ({ page }) => {
		await checkPage(page, path);
	});
}

test.describe('for staff', () => {
	test.use({ storageState: staffFile });
	for (const path of forStaff) {
		test(`${path} meets WCAG 2.2 AA`, async ({ page }) => {
			await checkPage(page, path);
		});
	}
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });
	for (const path of signedOutPages) {
		test(`${path} meets WCAG 2.2 AA`, async ({ page }) => {
			await checkPage(page, path);
		});
	}
});

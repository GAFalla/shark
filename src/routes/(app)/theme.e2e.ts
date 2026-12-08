import type { Page } from '@playwright/test';
import { expect, test } from '../../../playwright/fixtures.ts';

const background = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.body).backgroundColor);

/**
 * Chooses a theme in the account menu. The page changes at once, but the cookie that keeps the
 * choice comes with the server's answer a moment later, so this waits for it: a reload any
 * sooner would show the theme from before.
 */
async function chooseTheme(page: Page, name: 'Light' | 'Dark' | 'System') {
	await page.getByRole('button', { name: /Account/ }).click();
	await Promise.all([
		page.waitForResponse((response) => response.url().includes('/setTheme') && response.ok()),
		page.getByRole('menuitemradio', { name }).click()
	]);
	await page.keyboard.press('Escape');
}

test('follows the operating system until a theme is chosen', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	const light = await background(page);

	await page.emulateMedia({ colorScheme: 'dark' });
	const dark = await background(page);
	expect(dark).not.toBe(light);

	// A choice overrides the operating system, and the server renders it on the next visit.
	await chooseTheme(page, 'Light');
	await expect(page.locator('html')).toHaveClass('light');
	expect(await background(page)).toBe(light);

	await page.reload();
	await expect(page.locator('html')).toHaveClass('light');
	expect(await background(page)).toBe(light);

	await page.getByRole('button', { name: /Account/ }).click();
	await expect(page.getByRole('menuitemradio', { name: 'Light' })).toBeChecked();
	await page.keyboard.press('Escape');

	// Back to following the operating system, which is still dark.
	await chooseTheme(page, 'System');
	await page.reload();
	await expect(page.locator('html')).not.toHaveClass(/light|dark/);
	expect(await background(page)).toBe(dark);
});

test('the chosen theme is in the page the server sends', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	await chooseTheme(page, 'Dark');
	await expect(page.locator('html')).toHaveClass('dark');

	const html = await (await page.request.get('/')).text();
	expect(html).toMatch(/<html[^>]*class="dark"/);
});

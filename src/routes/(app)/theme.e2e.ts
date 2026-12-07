import type { Page } from '@playwright/test';
import { expect, test } from '../../../playwright/fixtures.ts';

const background = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function chooseTheme(page: Page, name: 'Light' | 'Dark' | 'System') {
	await page.getByRole('button', { name: /Account/ }).click();
	await page.getByRole('menuitemradio', { name }).click();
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

	// The page changes at once, and the cookie arrives with the server's answer a moment later.
	await expect
		.poll(async () => (await page.request.get('/')).text())
		.toMatch(/<html[^>]*class="dark"/);
});

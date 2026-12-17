import { expect, signedOut, test } from '../../playwright/fixtures.ts';

// The page's `lang` names the language and the region dates are written for (src/lib/format.ts),
// which the browser reads back to format them the same way as the server.

test.describe('a browser that asks for American English', () => {
	test.use({ storageState: signedOut, locale: 'en-US' });

	test('gets American dates', async ({ page }) => {
		await page.goto('/sign-in');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
	});
});

test.describe('a browser that asks for a language the app does not have', () => {
	test.use({ storageState: signedOut, locale: 'de-DE' });

	test('gets English, and dates as the English is written: British', async ({ page }) => {
		await page.goto('/sign-in');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
	});
});

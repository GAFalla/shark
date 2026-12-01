import type { Page } from '@playwright/test';
import { adminFile, expect, signedOut, test } from '../../playwright/fixtures.ts';

/** Collects the Content Security Policy violations the browser reports while a test runs. */
function watchForViolations(page: Page) {
	const violations: string[] = [];
	page.on('console', (message) => {
		if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
			violations.push(message.text());
		}
	});
	return violations;
}

test('pages carry the security headers', async ({ page }) => {
	const response = await page.goto('/');
	const headers = response!.headers();

	// SvelteKit adds a fresh nonce for its own inline scripts on every request.
	expect(headers['content-security-policy']).toMatch(/script-src 'self' 'nonce-[^']+'/);
	expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['referrer-policy']).toBe('same-origin');
	expect(headers['x-frame-options']).toBe('DENY');
	// Only over HTTPS, and the tests run over HTTP.
	expect(headers['strict-transport-security']).toBeUndefined();
});

test('endpoints carry them too', async ({ request }) => {
	const response = await request.get('/health');
	expect(response.headers()['x-content-type-options']).toBe('nosniff');
	expect(response.headers()['referrer-policy']).toBe('same-origin');
});

test('the signed-in pages break no part of the policy', async ({ page }) => {
	const violations = watchForViolations(page);

	await page.goto('/');
	await page.getByRole('button', { name: /^Account / }).click();
	await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
	await page.keyboard.press('Escape');

	await page.getByRole('link', { name: 'Notes' }).click();
	const text = `Policy check ${crypto.randomUUID()}`;
	await page.getByLabel('New note').fill(text);
	await page.getByRole('button', { name: 'Add note' }).click();
	await expect(page.getByText('Note added')).toBeVisible();
	await page.getByRole('button', { name: `Delete note: ${text}` }).click();
	await expect(page.getByText('Note deleted')).toBeVisible();

	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
	await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();

	expect(violations).toEqual([]);
});

test.describe('as an admin', () => {
	test.use({ storageState: adminFile });

	test('the admin page breaks no part of the policy', async ({ page }) => {
		const violations = watchForViolations(page);
		await page.goto('/admin');
		await expect(page.getByRole('heading', { name: 'Admin' })).toBeVisible();
		expect(violations).toEqual([]);
	});
});

test.describe('signed out', () => {
	test.use({ storageState: signedOut });

	test('the public pages break no part of the policy', async ({ page }) => {
		const violations = watchForViolations(page);
		for (const path of ['/sign-in', '/sign-up', '/forgot-password', '/check-email']) {
			await page.goto(path);
			await expect(page.getByRole('heading').first()).toBeVisible();
		}
		// A form message rendered by the client.
		await page.goto('/sign-up');
		await page.getByRole('button', { name: 'Create account' }).click();
		await expect(page.getByText('Enter your name.')).toBeVisible();

		expect(violations).toEqual([]);
	});
});

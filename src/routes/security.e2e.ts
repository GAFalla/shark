import type { Page } from '@playwright/test';
import { expect, signedOut, staffFile, test } from '../../playwright/fixtures.ts';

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

test('every response names the request, so a report can be matched to its log lines', async ({
	page,
	request
}) => {
	const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/;
	const pageResponse = await page.goto('/');
	expect(pageResponse!.headers()['x-request-id']).toMatch(uuid);
	const endpoint = await request.get('/health');
	expect(endpoint.headers()['x-request-id']).toMatch(uuid);
	expect(endpoint.headers()['x-request-id']).not.toBe(pageResponse!.headers()['x-request-id']);
});

test('the signed-in pages break no part of the policy', async ({ page }) => {
	const violations = watchForViolations(page);

	await page.goto('/');
	await page.getByRole('button', { name: /^Account / }).click();
	await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
	await page.keyboard.press('Escape');

	await page.getByRole('link', { name: 'Notes', exact: true }).click();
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

test.describe('as staff', () => {
	test.use({ storageState: staffFile });

	test('the staff pages break no part of the policy', async ({ page }) => {
		const violations = watchForViolations(page);
		await page.goto('/staff/users');
		await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
		await page.goto('/staff/notes');
		await expect(page.getByRole('heading', { name: 'All notes' })).toBeVisible();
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
		await expect(page.locator('form').getByText('Enter your name.')).toBeVisible();

		expect(violations).toEqual([]);
	});
});

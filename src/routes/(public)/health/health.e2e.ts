import { expect, signedOut, test } from '../../../../playwright/fixtures.ts';

// Hosts call the health check without signing in.
test.use({ storageState: signedOut });

test('the health check reports the app and its database are up', async ({ request }) => {
	const response = await request.get('/health');
	expect(response.status()).toBe(200);
	expect(response.headers()['cache-control']).toBe('no-store');
	expect(await response.json()).toEqual({ status: 'ok' });
});

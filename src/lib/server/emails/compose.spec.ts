import { describe, expect, test } from 'vitest';
import { composeEmail } from './compose.ts';
import { emails } from './templates.ts';

const url = 'https://app.example.com/verify-email?token=abc&change=confirm';

describe('composing an email', () => {
	test('makes a plain-text version, with the link on a line of its own under its label', async () => {
		const { subject, text } = await composeEmail(emails.verifyEmail({ name: 'Ada' }, url, 'en'));
		expect(subject).toBe('Confirm your email address');
		expect(text).toBe(
			[
				'Hello Ada,',
				'Confirm your email address to finish creating your account.',
				`Confirm email address\n${url}`,
				'If you did not create an account, you can ignore this email.',
				'Sent by shark.'
			].join('\n\n')
		);
	});

	test('makes an HTML version from the same words, with the link as a button', async () => {
		const { html } = await composeEmail(emails.verifyEmail({ name: 'Ada' }, url, 'en'));
		expect(html).toMatch(/^<!doctype html>/);
		expect(html).toContain('<html lang="en">');
		expect(html).toContain('<title>Confirm your email address</title>');
		expect(html).toContain('Hello Ada,');
		expect(html).toContain('>Confirm email address<');
		expect(html).toContain(`href="${url.replaceAll('&', '&amp;')}"`);
	});

	test('starts with hidden text for the inbox to show: the first sentence', async () => {
		const { html } = await composeEmail(emails.verifyEmail({ name: 'Ada' }, url, 'en'));
		const body = html.slice(html.indexOf('<body'));
		const hidden = /<div style="display:none;[^"]*">\s*([^<\u00a0]+)/.exec(body);
		expect(hidden?.[1].trim()).toBe('Confirm your email address to finish creating your account.');
		expect(body.indexOf(hidden?.[0] ?? '')).toBeLessThan(body.indexOf('Hello Ada,'));
	});

	test('gives Outlook for Windows a card of fixed width, since it ignores max-width', async () => {
		const { html } = await composeEmail(emails.verifyEmail({ name: 'Ada' }, url, 'en'));
		expect(html).toContain('<!--[if mso]><table role="presentation" width="560"');
		expect(html).toContain('<!--[if mso]></td></tr></table><![endif]-->');
	});

	test('escapes what people typed, such as their name', async () => {
		const { html } = await composeEmail(
			emails.verifyEmail({ name: '<script>alert(1)</script>' }, url, 'en')
		);
		expect(html).not.toContain('<script>');
		expect(html).toContain('&lt;script>');
	});

	test('falls back to the app language for one it does not have', async () => {
		const { html } = await composeEmail(emails.verifyEmail({ name: 'Ada' }, url, 'xx'));
		expect(html).toContain('<html lang="en">');
	});
});

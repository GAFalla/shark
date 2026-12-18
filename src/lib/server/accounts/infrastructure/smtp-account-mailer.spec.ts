import { describe, expect, test, vi } from 'vitest';
import type { EmailContent } from '#lib/server/email.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { makeSmtpAccountMailer } from './smtp-account-mailer.ts';
import { m } from '#lib/paraglide/messages.js';

// The real email content, with the sending replaced: the use case tests use a fake mailer, so
// this is where a mistake in writing the email shows.

const deliverEmail = vi.hoisted(() => vi.fn((_to: string, _content: unknown) => Promise.resolve()));
vi.mock('#lib/server/email.ts', async (actual) => ({
	...(await actual<typeof import('#lib/server/email.ts')>()),
	deliverEmail
}));

describe('the password-changed email', () => {
	test('says when, in UTC, and links to resetting the password', async () => {
		await makeSmtpAccountMailer().sendPasswordChanged({
			type: 'accounts.password_changed',
			actor: { id: 'ada' as UserId, name: 'Ada' },
			email: 'ada@example.com',
			changedAt: '2026-12-07T09:30:00.000Z',
			locale: 'not-a-language'
		});

		const [to, content] = deliverEmail.mock.calls[0] as [string, EmailContent];
		expect(to).toBe('ada@example.com');
		expect(content.subject).toBe(m.email_password_changed_subject());
		expect(content.locale).toBe('en');
		expect(content.greeting).toBe(m.email_greeting({ name: 'Ada' }));
		expect(content.before[0]).toContain('7 December 2026');
		expect(content.before[0]).toContain('9:30');
		expect(content.before[0]).toContain('UTC');
		expect(content.action?.url).toMatch(/^https?:\/\/\S+\/forgot-password$/);
	});
});

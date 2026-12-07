import { describe, expect, test, vi } from 'vitest';
import type { UserId } from '#lib/server/shared/ids.ts';
import { makeSmtpAccountMailer } from './smtp-account-mailer.ts';

// The real email text, with the sending replaced: the use case tests use a fake mailer, so this
// is where a mistake in writing the email shows.

const deliverEmail = vi.hoisted(() => vi.fn((_message: unknown) => Promise.resolve()));
vi.mock('#lib/server/email.ts', () => ({ deliverEmail }));

describe('the password-changed email', () => {
	test('says when, in UTC, and links to resetting the password', async () => {
		await makeSmtpAccountMailer().sendPasswordChanged({
			type: 'accounts.password_changed',
			actor: { id: 'ada' as UserId, name: 'Ada' },
			email: 'ada@example.com',
			changedAt: '2026-12-07T09:30:00.000Z',
			locale: 'en'
		});

		const [message] = deliverEmail.mock.calls[0] as [{ to: string; subject: string; text: string }];
		expect(message.to).toBe('ada@example.com');
		expect(message.subject).toBe('Your password was changed');
		expect(message.text).toContain('December 7, 2026');
		expect(message.text).toContain('9:30');
		expect(message.text).toContain('UTC');
		expect(message.text).toMatch(/https?:\/\/\S+\/forgot-password/);
	});
});

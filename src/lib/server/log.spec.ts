import { Writable } from 'node:stream';
import { describe, expect, test } from 'vitest';
import { makeLogger, maskEmails } from './log.ts';

/** A logger whose lines are collected, parsed, instead of written out. */
function capture() {
	const lines: Record<string, unknown>[] = [];
	const stream = new Writable({
		write(chunk, _encoding, done) {
			lines.push(JSON.parse(String(chunk)) as Record<string, unknown>);
			done();
		}
	});
	return { logger: makeLogger('debug', stream), lines };
}

describe('the log', () => {
	test('writes one JSON object per line, with the level as a word', () => {
		const { logger, lines } = capture();
		logger.info({ userId: 'u1' }, 'Request');
		expect(lines).toHaveLength(1);
		expect(lines[0]).toMatchObject({ level: 'info', userId: 'u1', msg: 'Request' });
		expect(Object.keys(lines[0])).toEqual(['level', 'time', 'userId', 'msg']);
	});

	test('leaves out fields that hold secrets or personal details', () => {
		const { logger, lines } = capture();
		logger.info(
			{
				password: 'hunter2',
				email: 'ada@example.com',
				body: { newPassword: 'x', token: 'y', to: 'bob@example.com' },
				userId: 'u1'
			},
			'Something'
		);
		expect(lines[0]).toMatchObject({
			password: '[redacted]',
			email: '[redacted]',
			body: { newPassword: '[redacted]', token: '[redacted]', to: '[redacted]' },
			userId: 'u1'
		});
	});

	test('masks email addresses in messages and errors', () => {
		const { logger, lines } = capture();
		logger.error(
			{ err: new Error('550 Mailbox <ada@example.com> unavailable') },
			'Could not send to bob@example.com'
		);
		const [line] = lines as [{ msg: string; err: { message: string; stack: string } }];
		expect(line.msg).toBe('Could not send to [email]');
		expect(line.err.message).toBe('550 Mailbox <[email]> unavailable');
		expect(line.err.stack).not.toContain('ada@example.com');
	});

	test('does not mistake other text for an address', () => {
		expect(maskEmails('Outbox: gave up on "workspaces.email-invitation"')).toBe(
			'Outbox: gave up on "workspaces.email-invitation"'
		);
		expect(maskEmails('ada.lovelace+test@mail.example.co.uk')).toBe('[email]');
	});
});

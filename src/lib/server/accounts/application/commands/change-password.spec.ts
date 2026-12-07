import { describe, expect, test, vi } from 'vitest';
import { fakeEventRecorder, fakeUnitOfWork, testActor } from '#lib/server/shared/testing.ts';
import { WrongPasswordError } from '../../domain/account.ts';
import type { AccountEvent } from '../../domain/events.ts';
import { makeChangePassword } from './change-password.ts';

const ada = testActor('Ada');
const now = () => new Date('2026-12-07T09:30:00Z');

function setup(accepted: boolean) {
	const changePassword = vi.fn(() => Promise.resolve(accepted));
	const events = fakeEventRecorder<AccountEvent>();
	const change = makeChangePassword({
		credentials: { changePassword },
		unitOfWork: fakeUnitOfWork({ events }),
		now
	});
	return { change, changePassword, events: events.events };
}

describe('changing the password', () => {
	test('passes both passwords on, and records the change so the person is told', async () => {
		const { change, changePassword, events } = setup(true);

		await change(ada, { currentPassword: 'old', newPassword: 'new-password', locale: 'en' });

		expect(changePassword).toHaveBeenCalledWith('old', 'new-password');
		expect(events).toEqual([
			{
				type: 'accounts.password_changed',
				actor: { id: ada.id, name: 'Ada' },
				email: ada.email,
				changedAt: '2026-12-07T09:30:00.000Z',
				locale: 'en'
			}
		]);
	});

	test('refuses a wrong current password, and records nothing', async () => {
		const { change, events } = setup(false);
		await expect(
			change(ada, { currentPassword: 'wrong', newPassword: 'new-password', locale: 'en' })
		).rejects.toBeInstanceOf(WrongPasswordError);
		expect(events).toEqual([]);
	});
});

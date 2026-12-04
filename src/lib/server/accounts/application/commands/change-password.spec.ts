import { describe, expect, test, vi } from 'vitest';
import { testActor } from '#lib/server/shared/testing.ts';
import { WrongPasswordError } from '../../domain/account.ts';
import { makeChangePassword } from './change-password.ts';

describe('changing the password', () => {
	test('passes both passwords on, and refuses a wrong current one', async () => {
		const changePassword = vi.fn<() => Promise<boolean>>().mockResolvedValueOnce(true);
		const change = makeChangePassword({ credentials: { changePassword } });

		await change(testActor('Ada'), { currentPassword: 'old', newPassword: 'new-password' });
		expect(changePassword).toHaveBeenCalledWith('old', 'new-password');

		changePassword.mockResolvedValueOnce(false);
		await expect(
			change(testActor('Ada'), { currentPassword: 'wrong', newPassword: 'new-password' })
		).rejects.toBeInstanceOf(WrongPasswordError);
	});
});

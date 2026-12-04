import { describe, expect, test, vi } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { testActor } from '#lib/server/shared/testing.ts';
import { SameEmailError } from '../../domain/account.ts';
import { makeRequestEmailChange } from './request-email-change.ts';

const ada = testActor('Ada');

describe('changing the email address', () => {
	test('asks for the new address, written the one way', async () => {
		const requestEmailChange = vi.fn(() => Promise.resolve());
		await makeRequestEmailChange({ credentials: { requestEmailChange } })(ada, {
			email: ' Ada@New.example '
		});
		expect(requestEmailChange).toHaveBeenCalledWith('ada@new.example');
	});

	test('refuses the address it already has, and anything that is not an address', async () => {
		const requestEmailChange = vi.fn(() => Promise.resolve());
		const change = makeRequestEmailChange({ credentials: { requestEmailChange } });
		await expect(change(ada, { email: ada.email.toUpperCase() })).rejects.toBeInstanceOf(
			SameEmailError
		);
		await expect(change(ada, { email: 'ada' })).rejects.toBeInstanceOf(ValidationError);
		expect(requestEmailChange).not.toHaveBeenCalled();
	});
});

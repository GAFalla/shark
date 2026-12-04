import { describe, expect, test, vi } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { testActor } from '#lib/server/shared/testing.ts';
import { makeRenameAccount } from './rename-account.ts';

describe('renaming an account', () => {
	test('saves the trimmed name, and refuses an empty one', async () => {
		const accountRepository = { rename: vi.fn(() => Promise.resolve()) };
		const rename = makeRenameAccount({ accountRepository });
		const ada = testActor('Ada');

		await rename(ada, { name: '  Ada Lovelace ' });
		expect(accountRepository.rename).toHaveBeenCalledWith(ada.id, 'Ada Lovelace');
		await expect(rename(ada, { name: ' ' })).rejects.toBeInstanceOf(ValidationError);
	});
});

import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import {
	fakeEventRecorder,
	fakeUnitOfWork,
	testActor,
	workspaceA,
	workspaceB
} from '#lib/server/shared/testing.ts';
import { WrongPasswordError, type AccountMembership } from '../../domain/account.ts';
import type { AccountEvent } from '../../domain/events.ts';
import { makeDeleteAccount } from './delete-account.ts';

const ada = testActor('Ada', 'admin');

function setup(memberships: AccountMembership[], { password = true } = {}) {
	const accountRepository = {
		membershipsOf: vi.fn(() => Promise.resolve(memberships)),
		delete: vi.fn(() => Promise.resolve())
	};
	const credentials = {
		checkPassword: vi.fn(() => Promise.resolve(password)),
		signOut: vi.fn(() => Promise.resolve())
	};
	const events = fakeEventRecorder<AccountEvent>();
	const deleteAccount = makeDeleteAccount({
		unitOfWork: fakeUnitOfWork({ accountRepository, events }),
		credentials
	});
	return { deleteAccount, accountRepository, credentials, events: events.events };
}

const shared: AccountMembership = {
	workspaceId: workspaceA,
	workspaceName: 'Acme',
	role: 'admin',
	owners: 1,
	members: 3
};
const alone: AccountMembership = {
	workspaceId: workspaceB,
	workspaceName: "Ada's workspace",
	role: 'owner',
	owners: 1,
	members: 1
};

describe('deleting an account', () => {
	test('deletes it, records it with its workspaces, and signs out', async () => {
		const { deleteAccount, accountRepository, credentials, events } = setup([shared, alone]);

		await deleteAccount(ada, { password: 'secret' });

		expect(credentials.checkPassword).toHaveBeenCalledWith('secret');
		expect(accountRepository.delete).toHaveBeenCalledWith(ada.id);
		expect(events).toEqual([
			{
				type: 'accounts.account_deleted',
				actor: { id: ada.id, name: 'Ada' },
				memberships: [
					{ workspaceId: workspaceA, role: 'admin', abandoned: false },
					{ workspaceId: workspaceB, role: 'owner', abandoned: true }
				]
			}
		]);
		expect(credentials.signOut).toHaveBeenCalled();
	});

	test('needs the password', async () => {
		const { deleteAccount, accountRepository } = setup([alone], { password: false });
		await expect(deleteAccount(ada, { password: 'wrong' })).rejects.toBeInstanceOf(
			WrongPasswordError
		);
		expect(accountRepository.delete).not.toHaveBeenCalled();
	});

	test('is refused while it would leave a workspace with nobody to run it', async () => {
		const { deleteAccount, accountRepository, events } = setup([{ ...shared, role: 'owner' }]);
		await expect(deleteAccount(ada, { password: 'secret' })).rejects.toBeInstanceOf(ForbiddenError);
		expect(accountRepository.delete).not.toHaveBeenCalled();
		expect(events).toEqual([]);
	});
});

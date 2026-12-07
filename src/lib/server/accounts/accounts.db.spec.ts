import { eq } from 'drizzle-orm';
import { describe, expect, test } from 'vitest';
import { makeTestApp } from '#lib/server/app-testing.ts';
import { organization, user } from '#lib/server/db/schema.ts';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import { WrongPasswordError } from './index.ts';

// Accounts on Postgres, with what deleting one does to workspaces, through the outbox.

const exists = async (
	tx: Parameters<Parameters<typeof inRolledBackTransaction>[0]>[0],
	table: typeof user | typeof organization,
	id: string
) => (await tx.select({ id: table.id }).from(table).where(eq(table.id, id))).length > 0;

describe('an account', () => {
	test('is renamed, and others see the new name', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });

			await app.accounts.renameAccount(bob, { name: ' Robert ' });

			const names = (await app.workspaces.listMembers(ada)).members.map(({ name }) => name);
			expect(names).toEqual(['Ada', 'Robert']);
		}));

	test('cannot be deleted while it would leave a workspace with nobody to run it', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx);
			const ada = await addTestActor(tx, 'Ada');
			await addTestActor(tx, 'Bob', { workspace: ada.workspace });

			expect(await app.accounts.getAccount(ada)).toMatchObject({
				deletion: { blockedBy: [ada.workspace.name], deletes: [] }
			});
			await expect(app.accounts.deleteAccount(ada, { password: 'pw' })).rejects.toBeInstanceOf(
				ForbiddenError
			);
			expect(await exists(tx, user, ada.id)).toBe(true);
		}));

	test('needs its password to be deleted', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx, { wrongPassword: true });
			const ada = await addTestActor(tx, 'Ada');
			await expect(app.accounts.deleteAccount(ada, { password: 'pw' })).rejects.toBeInstanceOf(
				WrongPasswordError
			);
			expect(await exists(tx, user, ada.id)).toBe(true);
		}));

	test('deleted, takes its empty workspaces, and leaves a note in the others', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob');
			// Bob also belongs to Ada's workspace, as an admin.
			await app.workspaces.inviteMember(ada, { email: bob.email, role: 'admin', locale: 'en' });
			const [invitation] = await app.workspaces.listMyInvitations(bob);
			await app.workspaces.acceptInvitation(bob, { id: invitation.id });

			expect(await app.accounts.getAccount(bob)).toMatchObject({
				deletion: { blockedBy: [], deletes: [bob.workspace.name] }
			});
			await app.accounts.deleteAccount(bob, { password: 'pw' });
			expect(app.credentials.signOut).toHaveBeenCalled();
			await app.deliver();

			expect(await exists(tx, user, bob.id)).toBe(false);
			// His own workspace had nobody else; Ada's keeps going without him.
			expect(await exists(tx, organization, bob.workspace.id)).toBe(false);
			const adaMembers = (await app.workspaces.listMembers(ada)).members;
			expect(adaMembers.map(({ name }) => name)).toEqual(['Ada']);
			const log = (await app.audit.listAuditLog(ada)).entries;
			// Entries from one transaction share a time, so look for it rather than at the top.
			expect(log.find((entry) => entry.action === 'member.account_deleted')).toMatchObject({
				actorName: 'Bob',
				previousRole: 'admin'
			});
		}));

	test('changing the password emails the person, once the outbox runs', () =>
		inRolledBackTransaction(async (tx) => {
			const app = makeTestApp(tx, { now: () => new Date('2026-12-07T09:30:00Z') });
			const ada = await addTestActor(tx, 'Ada');

			await app.accounts.changePassword(ada, {
				currentPassword: 'old-password',
				newPassword: 'new-password',
				locale: 'en'
			});
			expect(app.accountMailer.sendPasswordChanged).not.toHaveBeenCalled();
			await app.deliver();

			expect(app.accountMailer.sendPasswordChanged).toHaveBeenCalledWith(
				expect.objectContaining({
					email: ada.email,
					changedAt: '2026-12-07T09:30:00.000Z',
					locale: 'en'
				})
			);
		}));
});

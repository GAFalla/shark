import { describe, expect, test } from 'vitest';
import { addTestActor, addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { workspaceId, workspaceName } from './domain/workspace.ts';
import { makeWorkspaces } from './index.ts';
import { makeDrizzleWorkspaceReadModel } from './infrastructure/drizzle-workspace-read-model.ts';
import { makeDrizzleWorkspaceRepository } from './infrastructure/drizzle-workspace-repository.ts';

// The workspaces feature against Postgres, in a transaction that is rolled back.

describe('workspaces', () => {
	test('a user without one is given exactly one, as its owner', () =>
		inRolledBackTransaction(async (tx) => {
			const workspaces = makeWorkspaces({ db: tx, newId: newUuid });
			const ada = await addTestUser(tx, 'Ada');

			const first = await workspaces.addFirstWorkspace(ada, { name: "Ada's workspace" });
			const again = await workspaces.addFirstWorkspace(ada, { name: 'Another' });

			expect(again).toBe(first);
			expect(await workspaces.currentMembership(ada, {})).toEqual({
				workspace: { id: first, name: "Ada's workspace" },
				role: 'owner'
			});
		}));

	test('the current workspace is the one the session chose, if the user belongs to it', () =>
		inRolledBackTransaction(async (tx) => {
			const workspaces = makeWorkspaces({ db: tx, newId: newUuid });
			const ada = await addTestActor(tx, 'Ada');
			const cid = await addTestActor(tx, 'Cid');

			expect(
				await workspaces.currentMembership(ada, { activeWorkspaceId: ada.workspace.id })
			).toMatchObject({ workspace: { id: ada.workspace.id } });

			// Cid's workspace is not Ada's, so she gets her own instead.
			expect(
				await workspaces.currentMembership(ada, { activeWorkspaceId: cid.workspace.id })
			).toMatchObject({ workspace: { id: ada.workspace.id } });
		}));

	test('a user can have several, and belongs only to their own', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleWorkspaceRepository(tx, newUuid);
			const readModel = makeDrizzleWorkspaceReadModel(tx);
			const ada = await addTestActor(tx, 'Ada');
			const cid = await addTestActor(tx, 'Cid');
			const acme = { id: workspaceId(newUuid()), name: workspaceName('Acme') };

			await repository.addWithOwner(ada.id, acme);

			expect(await repository.isMember(ada.id, acme.id)).toBe(true);
			expect(await repository.isMember(cid.id, acme.id)).toBe(false);
			expect(await readModel.listFor(ada.id)).toEqual([
				{ workspace: { id: acme.id, name: 'Acme' }, role: 'owner' },
				{ workspace: { id: ada.workspace.id, name: ada.workspace.name }, role: 'owner' }
			]);
		}));
});

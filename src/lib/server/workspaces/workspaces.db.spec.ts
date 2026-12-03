import { describe, expect, test } from 'vitest';
import { addTestActor, addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeWorkspaces } from './index.ts';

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
});

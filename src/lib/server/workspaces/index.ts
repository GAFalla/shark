import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeAddFirstWorkspace } from './application/commands/add-first-workspace.ts';
import { makeCreateWorkspace } from './application/commands/create-workspace.ts';
import { makeSwitchWorkspace } from './application/commands/switch-workspace.ts';
import { makeCurrentMembership } from './application/queries/current-membership.ts';
import { makeListMyWorkspaces } from './application/queries/list-my-workspaces.ts';
import { makeDrizzleWorkspaceReadModel } from './infrastructure/drizzle-workspace-read-model.ts';
import { makeDrizzleWorkspaceRepository } from './infrastructure/drizzle-workspace-repository.ts';
import { makeSvelteKitCurrentSession } from './infrastructure/sveltekit-current-session.ts';

// The workspaces feature as the rest of the app sees it. Entry points import from this file only.

/** Plugs the adapters into the use cases. `db` is the app's database or a transaction inside it. */
export function makeWorkspaces(deps: { db: Database; newId: IdGenerator }) {
	const workspaceRepository = makeDrizzleWorkspaceRepository(deps.db, deps.newId);
	const workspaceReadModel = makeDrizzleWorkspaceReadModel(deps.db);
	const currentSession = makeSvelteKitCurrentSession(deps.db);

	return {
		addFirstWorkspace: makeAddFirstWorkspace({ workspaceRepository, newId: deps.newId }),
		createWorkspace: makeCreateWorkspace({
			workspaceRepository,
			currentSession,
			newId: deps.newId
		}),
		switchWorkspace: makeSwitchWorkspace({ workspaceRepository, currentSession }),
		currentMembership: makeCurrentMembership({ workspaceReadModel }),
		listMyWorkspaces: makeListMyWorkspaces({ workspaceReadModel })
	};
}

/** The workspaces feature on the app's database, for the entry points. */
export const workspaces = makeWorkspaces({ db: appDatabase, newId: newUuid });

export { usersMayCreateWorkspaces } from './domain/workspace-policy.ts';
export type { Workspace, WorkspaceName } from './domain/workspace.ts';
export type { Membership } from './application/ports/workspace-read-model.ts';

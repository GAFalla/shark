import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { workspaceId, workspaceName, type Workspace } from '../../domain/workspace.ts';
import { usersMayCreateWorkspaces } from '../../domain/workspace-policy.ts';
import type { CurrentSession } from '../ports/current-session.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/** Creates a workspace owned by the actor, and switches the actor to it. */
export function makeCreateWorkspace({
	workspaceRepository,
	currentSession,
	newId,
	allowed = usersMayCreateWorkspaces
}: {
	workspaceRepository: Pick<WorkspaceRepository, 'addWithOwner'>;
	currentSession: CurrentSession;
	newId: IdGenerator;
	/** Whether this app lets people create workspaces; tests pass false to check the refusal. */
	allowed?: boolean;
}) {
	return async (actor: Actor, input: { name: string }): Promise<Workspace> => {
		if (!allowed) throw new ForbiddenError('This app does not let people create workspaces');
		const workspace = { id: workspaceId(newId()), name: workspaceName(input.name) };
		await workspaceRepository.addWithOwner(actor.id, workspace);
		await currentSession.setActiveWorkspace(workspace.id);
		return workspace;
	};
}

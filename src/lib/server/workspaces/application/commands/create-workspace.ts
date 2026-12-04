import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { workspaceId, workspaceName, type Workspace } from '../../domain/workspace.ts';
import { usersMayCreateWorkspaces } from '../../domain/workspace-policy.ts';
import type { CurrentSession } from '../ports/current-session.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/** Creates a workspace owned by the actor, and switches the actor to it. */
export function makeCreateWorkspace({
	unitOfWork,
	currentSession,
	newId,
	allowed = usersMayCreateWorkspaces
}: {
	unitOfWork: UnitOfWork<{
		workspaceRepository: Pick<WorkspaceRepository, 'addWithOwner'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
	currentSession: CurrentSession;
	newId: IdGenerator;
	/** Whether this app lets people create workspaces; tests pass false to check the refusal. */
	allowed?: boolean;
}) {
	return async (actor: Actor, input: { name: string }): Promise<Workspace> => {
		if (!allowed) throw new ForbiddenError('This app does not let people create workspaces');
		const workspace = { id: workspaceId(newId()), name: workspaceName(input.name) };

		await unitOfWork.run(async ({ workspaceRepository, events }) => {
			await workspaceRepository.addWithOwner(actor.id, workspace);
			await events.record({
				type: 'workspaces.workspace_created',
				workspaceId: workspace.id,
				workspaceName: workspace.name,
				actor: { id: actor.id, name: actor.name }
			});
		});
		await currentSession.setActiveWorkspace(workspace.id);
		return workspace;
	};
}

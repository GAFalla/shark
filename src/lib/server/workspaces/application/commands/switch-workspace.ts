import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { workspaceId } from '../../domain/workspace.ts';
import type { CurrentSession } from '../ports/current-session.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/** Switches the actor to another workspace they belong to. */
export function makeSwitchWorkspace({
	workspaceRepository,
	currentSession
}: {
	workspaceRepository: Pick<WorkspaceRepository, 'isMember'>;
	currentSession: CurrentSession;
}) {
	return async (actor: Actor, input: { workspaceId: string }) => {
		const id = workspaceId(input.workspaceId);
		// A workspace they do not belong to and one that does not exist look the same.
		if (!(await workspaceRepository.isMember(actor.id, id))) throw new NotFoundError('Workspace');
		await currentSession.setActiveWorkspace(id);
	};
}

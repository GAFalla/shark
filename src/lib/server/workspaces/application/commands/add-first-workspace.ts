import type { IdGenerator, UserId } from '#lib/server/shared/ids.ts';
import { workspaceId, workspaceName } from '../../domain/workspace.ts';
import type { WorkspaceRepository } from '../ports/workspace-repository.ts';

/**
 * Gives a user their own workspace if they have none yet. It takes the user, not an actor,
 * because it runs while the actor is being built (src/lib/server/access.ts).
 */
export function makeAddFirstWorkspace({
	workspaceRepository,
	newId
}: {
	workspaceRepository: Pick<WorkspaceRepository, 'addFirstFor'>;
	newId: IdGenerator;
}) {
	return (user: { id: UserId }, input: { name: string }) =>
		workspaceRepository.addFirstFor(user.id, {
			id: workspaceId(newId()),
			name: workspaceName(input.name)
		});
}
